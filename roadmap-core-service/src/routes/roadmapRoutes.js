const express = require('express');
const router = express.Router();
const roadmapController = require('../controller/roadmapController');

function requireInternalToken(req, res, next) {
  const configuredToken = process.env.INTERNAL_SERVICE_TOKEN || 'pathpilot-local-internal-token';
  if (req.headers['x-internal-service-token'] !== configuredToken) {
    return res.status(403).json({ success: false, message: 'Internal service authentication failed' });
  }
  next();
}

router.post('/internal/users/lookup', requireInternalToken, roadmapController.lookupUser);
router.post('/internal/users', requireInternalToken, roadmapController.createUser);
router.get('/internal/reminders/daily', requireInternalToken, roadmapController.getDailyReminderCandidates);
router.use(requireInternalToken);

// 1. Goal & Roadmap Creation
router.post('/goals', roadmapController.createGoal);

// 2. Fetch Goal by ID & User Goals
router.get('/goals/:goalId', roadmapController.getGoalById);
router.get('/users/:userId/goals', roadmapController.getUserGoals);
router.post('/goals/:goalId/re-adapt', roadmapController.rebalanceGoal);
router.get('/milestones/:milestoneId', roadmapController.getMilestoneForNotes);
router.put('/milestones/:milestoneId/notes', roadmapController.saveMilestoneNotes);

// 3. Complete Daily Task & Streak Engine
router.patch('/tasks/:taskId/complete', roadmapController.completeTask);
router.post('/tasks/:taskId/complete', roadmapController.completeTask);
router.post('/notifications/log', roadmapController.createNotificationLog);

module.exports = router;
