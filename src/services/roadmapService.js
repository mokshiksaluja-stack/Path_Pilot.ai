const roadmapRepository = require('../repositories/roadmapRepository');

/**
 * Service Layer (Business Logic Layer)
 * Contains domain logic, date calculations, validation, and orchestrates repositories.
 */

// 1. Create Goal & Roadmap Tree
exports.createGoal = async ({ userId, title, description, targetDays, dailyHours, roadmapData }) => {
  if (!userId || !title || !roadmapData || !roadmapData.milestones) {
    const error = new Error('Validation failed: userId, title, and roadmapData with milestones are required.');
    error.statusCode = 400;
    throw error;
  }

  const totalDays = parseInt(targetDays, 10) || roadmapData.totalDays || 30;
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + totalDays);

  const goalData = {
    userId,
    title,
    description: description || null,
    targetDate,
    dailyHours: parseFloat(dailyHours) || 2.0,
    status: 'IN_PROGRESS',
  };

  const createdGoal = await roadmapRepository.createGoalWithRoadmap(goalData, {
    ...roadmapData,
    totalDays,
  });

  // Return full hydrated relational tree
  return await roadmapRepository.findGoalById(createdGoal.id);
};

// 2. Fetch Goal by ID
exports.getGoalById = async (goalId, userId) => {
  const goal = await roadmapRepository.findGoalById(goalId);
  if (!goal || (userId && goal.userId !== userId)) {
    const error = new Error('Goal not found');
    error.statusCode = 404;
    throw error;
  }
  return goal;
};

// 3. Fetch User Goals
exports.getUserGoals = async (userId) => {
  return await roadmapRepository.findGoalsByUserId(userId);
};

exports.getMilestoneForNotes = async (milestoneId, userId) => {
  const milestone = await roadmapRepository.findMilestoneForNotes(milestoneId, userId);
  if (!milestone) {
    const error = new Error('Milestone not found');
    error.statusCode = 404;
    throw error;
  }
  return milestone;
};

exports.saveMilestoneNotes = async ({ milestoneId, userId, notes }) => {
  await exports.getMilestoneForNotes(milestoneId, userId);
  if (!notes || typeof notes !== 'object') {
    const error = new Error('Structured milestone notes are required');
    error.statusCode = 400;
    throw error;
  }
  return roadmapRepository.saveMilestoneNotes(milestoneId, notes);
};

// 4. Complete Daily Task & Calculate Streak Metrics
exports.completeTask = async (taskId, feedback, userId) => {
  const task = await roadmapRepository.findTaskWithDetails(taskId);

  if (!task) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  const user = task.milestone.roadmap.goal.user;
  if (userId && user.id !== userId) {
    const error = new Error('Task not found');
    error.statusCode = 404;
    throw error;
  }

  // Idempotent check: If already completed, return without double-bumping streak
  if (task.isCompleted) {
    return {
      task,
      user: {
        id: user.id,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
      },
      streakUpdated: false,
      alreadyCompleted: true,
    };
  }

  const activeTask = await roadmapRepository.findFirstPendingTaskForGoal(task.milestone.roadmap.goal.id);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const taskDate = task.scheduledDate ? new Date(task.scheduledDate) : null;
  const activeDateKey = activeTask?.scheduledDate ? new Date(activeTask.scheduledDate).toISOString().slice(0, 10) : null;
  const taskDateKey = taskDate ? taskDate.toISOString().slice(0, 10) : null;
  const belongsToActiveBatch = task.dayNumber === activeTask?.dayNumber
    || (activeDateKey && taskDateKey && activeDateKey === taskDateKey);
  if (!activeTask || !belongsToActiveBatch || (taskDate && taskDate > endOfToday)) {
    const error = new Error('This task is locked. Complete today\'s learning before moving ahead.');
    error.statusCode = 423;
    throw error;
  }

  // Streak Engine: Calendar Day Math
  const now = new Date();
  const lastActive = new Date(user.lastActiveAt);

  const nowDateOnly = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const lastActiveDateOnly = Date.UTC(
    lastActive.getFullYear(),
    lastActive.getMonth(),
    lastActive.getDate()
  );

  const diffInDays = Math.floor((nowDateOnly - lastActiveDateOnly) / (1000 * 60 * 60 * 24));

  let newStreak = user.currentStreak;
  let streakUpdated = false;

  if (diffInDays === 0) {
    // Already completed a task today; maintain streak
    if (newStreak === 0) {
      newStreak = 1;
      streakUpdated = true;
    }
  } else if (diffInDays === 1) {
    // Consecutive day completion! Increment streak
    newStreak += 1;
    streakUpdated = true;
  } else {
    // Missed 1+ days: Reset streak to 1
    newStreak = 1;
    streakUpdated = true;
  }

  const newLongestStreak = Math.max(user.longestStreak, newStreak);

  const streakUpdates = {
    newStreak,
    newLongestStreak,
    now,
    streakUpdated,
  };

  return await roadmapRepository.completeTaskWithStreak(
    taskId,
    user.id,
    feedback,
    streakUpdates
  );
};

exports.rebalanceGoal = async ({ goalId, userId, missedDays, currentPaceHours }) => {
  const days = Number.parseInt(missedDays, 10);
  const paceHours = Number.parseFloat(currentPaceHours);
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    const error = new Error('missedDays must be an integer between 1 and 30');
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isFinite(paceHours) || paceHours < 0.5 || paceHours > 12) {
    const error = new Error('currentPaceHours must be between 0.5 and 12 hours');
    error.statusCode = 400;
    throw error;
  }
  const goal = await roadmapRepository.rebalanceGoal(goalId, userId, days, paceHours);
  if (!goal) {
    const error = new Error('Goal not found');
    error.statusCode = 404;
    throw error;
  }
  return goal;
};

exports.createNotificationLog = async ({ userId, channel, status }) => {
  if (!userId || !['EMAIL', 'WHATSAPP'].includes(channel) || !['SENT', 'FAILED', 'SIMULATED'].includes(status)) {
    const error = new Error('Valid userId, channel, and status are required');
    error.statusCode = 400;
    throw error;
  }
  return roadmapRepository.createNotificationLog({ userId, channel, status });
};

exports.findUserForAuthentication = async (email) => {
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    const error = new Error('A valid email is required');
    error.statusCode = 400;
    throw error;
  }
  return roadmapRepository.findUserByEmail(email);
};

exports.createUser = async ({ email, name, passwordHash }) => {
  if (!email || !passwordHash || !name) {
    const error = new Error('email, name, and passwordHash are required');
    error.statusCode = 400;
    throw error;
  }
  const existing = await roadmapRepository.findUserByEmail(email);
  if (existing) {
    const error = new Error('An account with this email already exists');
    error.statusCode = 409;
    throw error;
  }
  return roadmapRepository.createUser({ email, name, passwordHash });
};

exports.getDailyReminderCandidates = async () => {
  const users = await roadmapRepository.findUsersWithActiveRoadmaps();
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  return users.flatMap((user) => {
    for (const goal of user.goals) {
      const pendingTasks = (goal.roadmap?.milestones || [])
        .flatMap((milestone) => milestone.dailyTasks || [])
        .sort((a, b) => new Date(a.scheduledDate || 0) - new Date(b.scheduledDate || 0) || a.dayNumber - b.dayNumber);
      const task = pendingTasks.find((candidate) => !candidate.scheduledDate || new Date(candidate.scheduledDate) <= endOfToday);
      if (task) {
        return [{
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          currentStreak: user.currentStreak,
          goalTitle: goal.title,
          taskTitle: task.title,
          estimatedMins: task.estimatedMins,
          resourceUrl: task.documentationUrl || task.resourceUrl,
        }];
      }
    }
    return [];
  });
};
