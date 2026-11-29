const roadmapService = require('../services/roadmapService');

/**
 * Controller Layer (HTTP Request / Response Handlers)
 * Thin handlers responsible for parsing HTTP input, invoking services, and sending JSON responses.
 */

// 1. POST /api/v1/core/goals
exports.createGoal = async (req, res, next) => {
  try {
    const { title, description, targetDays, dailyHours, roadmapData } = req.body;
    const userId = req.headers['x-user-id'] || req.body.userId;

    const goal = await roadmapService.createGoal({
      userId,
      title,
      description,
      targetDays,
      dailyHours,
      roadmapData,
    });

    return res.status(201).json({
      success: true,
      data: goal,
    });
  } catch (error) {
    next(error);
  }
};

// 2. GET /api/v1/core/goals/:goalId
exports.getGoalById = async (req, res, next) => {
  try {
    const { goalId } = req.params;
    const goal = await roadmapService.getGoalById(goalId, req.headers['x-user-id']);

    return res.status(200).json({
      success: true,
      data: goal,
    });
  } catch (error) {
    next(error);
  }
};

// 3. GET /api/v1/core/users/:userId/goals
exports.getUserGoals = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const authenticatedUserId = req.headers['x-user-id'];
    if (authenticatedUserId && authenticatedUserId !== userId) {
      return res.status(403).json({ success: false, message: 'Cannot access another user\'s goals' });
    }
    const goals = await roadmapService.getUserGoals(userId);

    return res.status(200).json({
      success: true,
      count: goals.length,
      data: goals,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMilestoneForNotes = async (req, res, next) => {
  try {
    const milestone = await roadmapService.getMilestoneForNotes(
      req.params.milestoneId,
      req.headers['x-user-id']
    );
    return res.status(200).json({ success: true, data: milestone });
  } catch (error) {
    next(error);
  }
};

exports.saveMilestoneNotes = async (req, res, next) => {
  try {
    const milestone = await roadmapService.saveMilestoneNotes({
      milestoneId: req.params.milestoneId,
      userId: req.headers['x-user-id'],
      notes: req.body.notes,
    });
    return res.status(200).json({ success: true, data: milestone });
  } catch (error) {
    next(error);
  }
};

// 4. PATCH or POST /api/v1/core/tasks/:taskId/complete
exports.completeTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { feedback, difficultyRating } = req.body;

    const result = await roadmapService.completeTask(
      taskId,
      feedback || difficultyRating,
      req.headers['x-user-id']
    );

    return res.status(200).json({
      success: true,
      message: result.alreadyCompleted
        ? 'Task was already marked as completed.'
        : 'Task marked as completed successfully!',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

exports.rebalanceGoal = async (req, res, next) => {
  try {
    const goal = await roadmapService.rebalanceGoal({
      goalId: req.params.goalId,
      userId: req.headers['x-user-id'],
      missedDays: req.body.missedDays,
      currentPaceHours: req.body.currentPaceHours,
    });
    return res.status(200).json({ success: true, data: goal });
  } catch (error) {
    next(error);
  }
};

exports.createNotificationLog = async (req, res, next) => {
  try {
    const log = await roadmapService.createNotificationLog(req.body);
    return res.status(201).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

exports.lookupUser = async (req, res, next) => {
  try {
    const user = await roadmapService.findUserForAuthentication(req.body.email);
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const user = await roadmapService.createUser(req.body);
    const { passwordHash, ...safeUser } = user;
    return res.status(201).json({ success: true, data: safeUser });
  } catch (error) {
    next(error);
  }
};

exports.getDailyReminderCandidates = async (req, res, next) => {
  try {
    const candidates = await roadmapService.getDailyReminderCandidates();
    return res.status(200).json({ success: true, count: candidates.length, data: candidates });
  } catch (error) {
    next(error);
  }
};
