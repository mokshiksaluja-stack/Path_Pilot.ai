const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

// Public auth endpoints
router.post('/login', rateLimiter, authController.login);
router.post('/register', rateLimiter, authController.register);

// Protected user profile endpoint
router.get('/me', authenticateToken, authController.me);

module.exports = router;

