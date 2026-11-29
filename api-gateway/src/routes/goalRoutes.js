const express = require('express');
const goalController = require('../controllers/goalController');
const { authenticateToken } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();
router.use(authenticateToken, rateLimiter);
router.post('/generate', (req, res, next) => goalController.generate(req, res, next));
router.post('/milestones/:milestoneId/notes', (req, res, next) => goalController.generateMilestoneNotes(req, res, next));
router.post('/:goalId/re-adapt', (req, res, next) => goalController.readapt(req, res, next));

module.exports = router;
