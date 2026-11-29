const express = require('express');
const router = express.Router();
const { proxyToCore, proxyToAI } = require('../controllers/proxyController');
const { authenticateToken } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

// 1. Roadmap Core Service Proxy Routes
// Protected by JWT Auth + Redis Rate Limiter
router.use('/core', authenticateToken, rateLimiter, proxyToCore);

// 2. AI Orchestrator Service Proxy Routes
// Protected by JWT Auth + Redis Rate Limiter
router.use('/ai', authenticateToken, rateLimiter, proxyToAI);

module.exports = router;

