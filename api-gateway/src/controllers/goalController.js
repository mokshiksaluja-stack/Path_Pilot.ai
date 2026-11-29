const axios = require('axios');

const CORE_SERVICE_URL = process.env.CORE_SERVICE_URL || 'http://localhost:5002';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || 'pathpilot-local-internal-token';
const AI_REQUEST_TIMEOUT_MS = Number(process.env.AI_REQUEST_TIMEOUT_MS || 180000);

function downstreamHeaders(user) {
  return {
    'content-type': 'application/json',
    'x-user-id': user.id,
    'x-user-email': user.email,
    'x-user-role': user.role,
    'x-internal-service-token': INTERNAL_SERVICE_TOKEN,
  };
}

class GoalController {
  async generate(req, res, next) {
    try {
      const { goalTitle, title, targetDays = 30, dailyHours = 2, skillLevel = 'Beginner' } = req.body;
      const normalizedTitle = String(goalTitle || title || '').trim();
      if (normalizedTitle.length < 3) {
        return res.status(400).json({ status: 'ERROR', message: 'A goal title of at least 3 characters is required' });
      }
      const aiResponse = await axios.post(
        `${AI_SERVICE_URL}/ai/v1/roadmap/generate`,
        { goalTitle: normalizedTitle, targetDays, dailyHours, skillLevel },
        { timeout: AI_REQUEST_TIMEOUT_MS, validateStatus: () => true }
      );
      if (aiResponse.status !== 200 || !aiResponse.data?.roadmap) {
        return res.status(aiResponse.status >= 400 ? aiResponse.status : 502).json({
          status: 'ERROR', message: 'The AI roadmap service could not generate a valid plan',
          details: aiResponse.data?.detail || undefined,
        });
      }

      if (aiResponse.data.cached) {
        const existingResponse = await axios.get(
          `${CORE_SERVICE_URL}/api/v1/core/users/${req.user.id}/goals`,
          { headers: downstreamHeaders(req.user), timeout: 15000, validateStatus: () => true }
        );
        const normalizedComparisonTitle = normalizedTitle.toLocaleLowerCase().replace(/\s+/g, ' ');
        const existingGoal = (existingResponse.data?.data || []).find((goal) => (
          goal.title.toLocaleLowerCase().trim().replace(/\s+/g, ' ') === normalizedComparisonTitle
          && Number(goal.roadmap?.totalDays) === Number(targetDays)
          && Number(goal.dailyHours) === Number(dailyHours)
        ));
        if (existingGoal) {
          return res.status(200).json({
            status: 'SUCCESS',
            cached: true,
            reusedExistingGoal: true,
            goalId: existingGoal.id,
            goal: existingGoal,
            agentTrace: aiResponse.data.agentTrace || [],
            providerTrace: aiResponse.data.providerTrace || [],
            cache: aiResponse.data.cache,
          });
        }
      }

      const coreResponse = await axios.post(
        `${CORE_SERVICE_URL}/api/v1/core/goals`,
        {
          title: normalizedTitle,
          targetDays,
          dailyHours,
          roadmapData: {
            ...aiResponse.data.roadmap,
            agentTrace: aiResponse.data.agentTrace || [],
          },
        },
        { headers: downstreamHeaders(req.user), timeout: 15000, validateStatus: () => true }
      );
      if (coreResponse.status !== 201) return res.status(coreResponse.status).json(coreResponse.data);
      return res.status(201).json({
        status: 'SUCCESS', cached: Boolean(aiResponse.data.cached),
        goalId: coreResponse.data.data.id,
        goal: coreResponse.data.data,
        agentTrace: aiResponse.data.agentTrace || [],
        providerTrace: aiResponse.data.providerTrace || [],
        cache: aiResponse.data.cache || { status: aiResponse.data.cached ? 'HIT' : 'UNKNOWN' },
      });
    } catch (error) {
      next(error);
    }
  }

  async generateMilestoneNotes(req, res, next) {
    try {
      const headers = downstreamHeaders(req.user);
      const milestoneResponse = await axios.get(
        `${CORE_SERVICE_URL}/api/v1/core/milestones/${req.params.milestoneId}`,
        { headers, timeout: 15000, validateStatus: () => true }
      );
      if (milestoneResponse.status !== 200) {
        return res.status(milestoneResponse.status).json(milestoneResponse.data);
      }

      const milestone = milestoneResponse.data.data;
      const tasks = milestone.dailyTasks || [];
      if (!tasks.length || tasks.some((task) => !task.isCompleted)) {
        return res.status(409).json({
          status: 'ERROR',
          message: 'Complete this milestone before generating its revision notes.',
        });
      }

      const aiResponse = await axios.post(
        `${AI_SERVICE_URL}/ai/v1/notes/generate`,
        {
          goalTitle: milestone.roadmap.goal.title,
          milestoneTitle: milestone.title,
          skillLevel: req.body.skillLevel || 'Beginner',
          tasks: tasks.map(({ title, description }) => ({ title, description })),
        },
        { timeout: AI_REQUEST_TIMEOUT_MS, validateStatus: () => true }
      );
      if (aiResponse.status !== 200 || !aiResponse.data?.notes) {
        return res.status(aiResponse.status >= 400 ? aiResponse.status : 502).json({
          status: 'ERROR',
          message: 'The Notes Synthesizer could not create this revision pack.',
          details: aiResponse.data?.detail,
        });
      }

      const savedResponse = await axios.put(
        `${CORE_SERVICE_URL}/api/v1/core/milestones/${req.params.milestoneId}/notes`,
        { notes: aiResponse.data.notes },
        { headers, timeout: 15000, validateStatus: () => true }
      );
      if (savedResponse.status !== 200) {
        return res.status(savedResponse.status).json(savedResponse.data);
      }

      return res.status(200).json({
        status: 'SUCCESS',
        agent: aiResponse.data.agent,
        providerTrace: aiResponse.data.providerTrace || [],
        notes: aiResponse.data.notes,
        milestone: savedResponse.data.data,
      });
    } catch (error) {
      next(error);
    }
  }

  async readapt(req, res, next) {
    try {
      const missedDays = Number.parseInt(req.body.missedDays, 10);
      const currentPaceHours = Number(req.body.currentPaceHours);
      const reason = String(req.body.reason || '').trim();
      if (!Number.isInteger(missedDays) || missedDays < 1 || missedDays > 30 || reason.length < 5
        || !Number.isFinite(currentPaceHours) || currentPaceHours < 0.5 || currentPaceHours > 12) {
        return res.status(400).json({ status: 'ERROR', message: 'missedDays (1-30), a reason, and currentPaceHours (0.5-12) are required' });
      }
      const [strategyResponse, coreResponse] = await Promise.all([
        axios.post(`${AI_SERVICE_URL}/ai/v1/schedule/re-adapt`,
          { goalId: req.params.goalId, missedDays, reason },
          { timeout: 15000, validateStatus: () => true }),
        axios.post(`${CORE_SERVICE_URL}/api/v1/core/goals/${req.params.goalId}/re-adapt`,
          { missedDays, currentPaceHours },
          { headers: downstreamHeaders(req.user), timeout: 15000, validateStatus: () => true }),
      ]);
      if (strategyResponse.status !== 200) return res.status(strategyResponse.status).json(strategyResponse.data);
      if (coreResponse.status !== 200) return res.status(coreResponse.status).json(coreResponse.data);
      const goal = coreResponse.data.data;
      return res.status(200).json({
        status: 'SUCCESS', goal,
        recoveryPlan: {
          shiftStrategy: 'SMOOTH_REDISTRIBUTION',
          originalTotalDays: Number(req.body.originalTargetDays || goal.roadmap.totalDays),
          adjustedTotalDays: goal.roadmap.totalDays,
          recommendedDailyHours: Number(req.body.currentPaceHours || goal.dailyHours),
          explanation: strategyResponse.data.strategy,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new GoalController();
