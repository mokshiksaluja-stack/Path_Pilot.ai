const prisma = require('../config/prisma');

/**
 * Repository Layer (Data Access Layer - DAL)
 * Directly handles all Prisma queries and database transactions.
 */

// 1. Create Goal, Roadmap, Milestones, and DailyTasks in an Atomic Transaction
exports.createGoalWithRoadmap = async (goalData, roadmapData) => {
  return await prisma.$transaction(async (tx) => {
    // 1.1 Insert Goal
    const goal = await tx.goal.create({
      data: goalData,
    });

    // 1.2 Insert Roadmap linked to Goal
    const roadmap = await tx.roadmap.create({
      data: {
        goalId: goal.id,
        summary: roadmapData.summary || `Personalized learning path for ${goalData.title}`,
        totalDays: roadmapData.totalDays,
        agentTrace: roadmapData.agentTrace || [],
      },
    });

    // 1.3 Insert Milestones and their Daily Tasks
    if (Array.isArray(roadmapData.milestones)) {
      for (let i = 0; i < roadmapData.milestones.length; i++) {
        const ms = roadmapData.milestones[i];
        const milestone = await tx.milestone.create({
          data: {
            roadmapId: roadmap.id,
            title: ms.title,
            orderIndex: i + 1,
          },
        });

        if (Array.isArray(ms.tasks)) {
          for (const task of ms.tasks) {
            const scheduledDate = new Date();
            scheduledDate.setUTCDate(scheduledDate.getUTCDate() + Math.max(0, (task.dayNumber || 1) - 1));
            await tx.dailyTask.create({
              data: {
                milestoneId: milestone.id,
                dayNumber: task.dayNumber || 1,
                title: task.title,
                description: task.description || '',
                resourceUrl: task.resourceUrl || null,
                documentationUrl: task.documentationUrl || task.resourceUrl || null,
                documentationTitle: task.documentationTitle || null,
                videoUrl: task.videoUrl || null,
                videoTitle: task.videoTitle || null,
                estimatedMins: task.estimatedMins || 30,
                difficulty: task.difficulty || 'MEDIUM',
                isCompleted: false,
                scheduledDate,
              },
            });
          }
        }
      }
    }

    return goal;
  });
};

exports.findUserByEmail = async (email) => prisma.user.findUnique({
  where: { email: email.toLowerCase() },
});

exports.createUser = async ({ email, name, passwordHash }) => prisma.user.create({
  data: { email: email.toLowerCase(), name, passwordHash },
});

exports.findUsersWithActiveRoadmaps = async () => prisma.user.findMany({
  select: {
    id: true,
    email: true,
    name: true,
    currentStreak: true,
    goals: {
      where: { status: 'IN_PROGRESS' },
      orderBy: { createdAt: 'desc' },
      select: {
        title: true,
        roadmap: {
          select: {
            milestones: {
              orderBy: { orderIndex: 'asc' },
              select: {
                dailyTasks: {
                  where: { isCompleted: false },
                  orderBy: [{ scheduledDate: 'asc' }, { dayNumber: 'asc' }],
                },
              },
            },
          },
        },
      },
    },
  },
});

exports.createNotificationLog = async ({ userId, channel, status }) =>
  prisma.notificationLog.create({ data: { userId, channel, status } });

exports.findMilestoneForNotes = async (milestoneId, userId) => prisma.milestone.findFirst({
  where: { id: milestoneId, roadmap: { goal: { userId } } },
  include: {
    dailyTasks: { orderBy: { dayNumber: 'asc' } },
    roadmap: { include: { goal: true } },
  },
});

exports.saveMilestoneNotes = async (milestoneId, notes) => prisma.milestone.update({
  where: { id: milestoneId },
  data: { notes, notesGeneratedAt: new Date() },
  include: { dailyTasks: { orderBy: { dayNumber: 'asc' } } },
});

exports.rebalanceGoal = async (goalId, userId, missedDays, currentPaceHours) => prisma.$transaction(async (tx) => {
  const goal = await tx.goal.findFirst({
    where: { id: goalId, userId },
    include: { roadmap: { include: { milestones: { include: { dailyTasks: true } } } } },
  });

  if (!goal) return null;

  const pendingTasks = goal.roadmap?.milestones
    .flatMap((milestone) => milestone.dailyTasks)
    .filter((task) => !task.isCompleted)
    .sort((a, b) => a.dayNumber - b.dayNumber) || [];

  const capacityMinutes = Math.max(30, Math.round(currentPaceHours * 60));
  const scheduleDate = new Date();
  scheduleDate.setUTCHours(12, 0, 0, 0);
  let minutesScheduled = 0;
  const scheduledUpdates = [];

  for (const task of pendingTasks) {
    const taskMinutes = Math.max(15, task.estimatedMins || 30);
    if (minutesScheduled > 0 && minutesScheduled + taskMinutes > capacityMinutes) {
      scheduleDate.setUTCDate(scheduleDate.getUTCDate() + 1);
      minutesScheduled = 0;
    }
    scheduledUpdates.push({ id: task.id, scheduledDate: new Date(scheduleDate) });
    minutesScheduled += taskMinutes;
  }

  await Promise.all(scheduledUpdates.map(({ id, scheduledDate }) => (
    tx.dailyTask.update({ where: { id }, data: { scheduledDate } })
  )));

  const targetDate = scheduledUpdates.length
    ? new Date(scheduledUpdates[scheduledUpdates.length - 1].scheduledDate)
    : new Date();
  const createdDay = new Date(goal.createdAt); createdDay.setUTCHours(0, 0, 0, 0);
  const targetDay = new Date(targetDate); targetDay.setUTCHours(0, 0, 0, 0);
  const adjustedTotalDays = Math.max(1, Math.round((targetDay - createdDay) / 86_400_000) + 1);

  await Promise.all([
    tx.goal.update({
      where: { id: goalId },
      data: { targetDate, dailyHours: currentPaceHours, status: 'IN_PROGRESS' },
    }),
    tx.roadmap.update({
      where: { goalId },
      data: { totalDays: adjustedTotalDays },
    }),
  ]);

  return tx.goal.findUnique({
    where: { id: goalId },
    include: {
      roadmap: {
        include: {
          milestones: {
            orderBy: { orderIndex: 'asc' },
            include: { dailyTasks: { orderBy: { dayNumber: 'asc' } } },
          },
        },
      },
    },
  });
});

// 2. Find Goal by ID with full nested relational tree
exports.findGoalById = async (goalId) => {
  return await prisma.goal.findUnique({
    where: { id: goalId },
    include: {
      roadmap: {
        include: {
          milestones: {
            orderBy: { orderIndex: 'asc' },
            include: {
              dailyTasks: {
                orderBy: { dayNumber: 'asc' },
                include: {
                  progressLogs: true,
                },
              },
            },
          },
        },
      },
    },
  });
};

// 3. Find all Goals for a specific User
exports.findGoalsByUserId = async (userId) => {
  return await prisma.goal.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      roadmap: {
        include: {
          milestones: {
            orderBy: { orderIndex: 'asc' },
            include: {
              dailyTasks: {
                orderBy: { dayNumber: 'asc' },
              },
            },
          },
        },
      },
    },
  });
};

// 4. Find Task by ID with parent User relation (for streak math)
exports.findTaskWithDetails = async (taskId) => {
  return await prisma.dailyTask.findUnique({
    where: { id: taskId },
    include: {
      milestone: {
        include: {
          roadmap: {
            include: {
              goal: {
                include: {
                  user: true,
                },
              },
            },
          },
        },
      },
    },
  });
};

exports.findFirstPendingTaskForGoal = async (goalId) => prisma.dailyTask.findFirst({
  where: {
    isCompleted: false,
    milestone: { roadmap: { goalId } },
  },
  orderBy: [
    { scheduledDate: 'asc' },
    { dayNumber: 'asc' },
  ],
});

// 5. Complete Task, Create Progress Log, and Update User Streak (Atomic Transaction)
exports.completeTaskWithStreak = async (taskId, userId, feedback, streakUpdates) => {
  return await prisma.$transaction(async (tx) => {
    // 5.1 Update task status
    const updatedTask = await tx.dailyTask.update({
      where: { id: taskId },
      data: {
        isCompleted: true,
        completedAt: new Date(),
      },
    });

    // 5.2 Log User Progress
    const progressLog = await tx.userProgress.create({
      data: {
        taskId,
        userFeedback: feedback || null,
      },
    });

    // 5.3 Update User Streak Metrics
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        currentStreak: streakUpdates.newStreak,
        longestStreak: streakUpdates.newLongestStreak,
        lastActiveAt: streakUpdates.now,
      },
    });

    return {
      task: updatedTask,
      progressLog,
      user: {
        id: updatedUser.id,
        currentStreak: updatedUser.currentStreak,
        longestStreak: updatedUser.longestStreak,
      },
      streakUpdated: streakUpdates.streakUpdated,
    };
  });
};
