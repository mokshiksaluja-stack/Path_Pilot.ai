const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticateToken } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

// Enqueue notification job (Protected by JWT and Rate Limiter)
router.post('/enqueue', authenticateToken, rateLimiter, (req, res, next) =>
  notificationController.enqueueNotification(req, res, next)
);

// Check queue metrics
router.get('/queue-status', authenticateToken, rateLimiter, (req, res, next) =>
  notificationController.getQueueStatus(req, res, next)
);

module.exports = router;

