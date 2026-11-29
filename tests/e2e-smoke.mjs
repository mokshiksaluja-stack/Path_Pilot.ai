import assert from 'node:assert/strict';

const baseUrl = process.env.PATHPILOT_API_URL || 'http://127.0.0.1:5050';
const aiUrl = process.env.PATHPILOT_AI_URL || 'http://127.0.0.1:5001';
const coreUrl = process.env.PATHPILOT_CORE_URL || 'http://127.0.0.1:5002';
let cacheHitVerified = false;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(options.timeout || 100_000),
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers || {}) },
  });
  const data = await response.json();
  return { response, data };
}

const health = await request('/health');
assert.equal(health.response.status, 200);

const invalidLogin = await request('/api/v1/auth/login', {
  method: 'POST', body: JSON.stringify({ email: 'alex@pathpilot.ai', password: 'wrong-password' }),
});
assert.equal(invalidLogin.response.status, 401);

const login = await request('/api/v1/auth/login', {
  method: 'POST', body: JSON.stringify({ email: 'alex@pathpilot.ai', password: 'Password123!' }),
});
assert.equal(login.response.status, 200);
assert.ok(login.data.token);
const headers = { authorization: `Bearer ${login.data.token}` };

const registration = await request('/api/v1/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email: `e2e-${Date.now()}@pathpilot.test`,
    name: 'E2E Learner',
    password: 'StrongTestPassword123!',
  }),
});
assert.equal(registration.response.status, 201);
assert.equal(registration.data.user.currentStreak, 0);
assert.equal(registration.data.user.longestStreak, 0);
const forbiddenGoals = await request(`/api/v1/core/users/${login.data.user.id}/goals`, {
  headers: { authorization: `Bearer ${registration.data.token}` },
});
assert.equal(forbiddenGoals.response.status, 403);

const goals = await request(`/api/v1/core/users/${login.data.user.id}/goals`, { headers });
assert.equal(goals.response.status, 200);
assert.ok(goals.data.data.length > 0);
let goal = goals.data.data[0];
const directCore = await fetch(`${coreUrl}/api/v1/core/goals/${goal.id}`);
assert.equal(directCore.status, 403);
const taskSets = goals.data.data.map((candidateGoal) => ({
  goal: candidateGoal,
  tasks: candidateGoal.roadmap.milestones.flatMap((item) => item.dailyTasks).sort((a, b) => a.dayNumber - b.dayNumber),
}));
const endOfToday = new Date();
endOfToday.setHours(23, 59, 59, 999);
const nextTasks = taskSets.map(({ goal: candidateGoal, tasks }) => ({
  goal: candidateGoal,
  task: tasks.find((item) => !item.isCompleted),
})).filter(({ task: candidateTask }) => candidateTask);
const dueCandidate = nextTasks.find(({ task: candidateTask }) => !candidateTask.scheduledDate || new Date(candidateTask.scheduledDate) <= endOfToday);
const futureCandidate = nextTasks.find(({ task: candidateTask }) => candidateTask.scheduledDate && new Date(candidateTask.scheduledDate) > endOfToday);
let task = dueCandidate?.task;

if (dueCandidate) {
  goal = dueCandidate.goal;
  const completed = await request(`/api/v1/core/tasks/${task.id}/complete`, {
    method: 'PATCH', headers, body: JSON.stringify({ feedback: 'MEDIUM' }),
  });
  assert.equal(completed.response.status, 200);
  assert.equal(completed.data.data.task.isCompleted, true);
} else {
  task = taskSets.flatMap(({ tasks }) => tasks).find((item) => item.isCompleted);
  assert.ok(task, 'Expected a completed task when no due pending task exists');
}

const duplicate = await request(`/api/v1/core/tasks/${task.id}/complete`, {
  method: 'PATCH', headers, body: JSON.stringify({ feedback: 'MEDIUM' }),
});
assert.equal(duplicate.response.status, 200);
assert.equal(duplicate.data.data.alreadyCompleted, true);

if (futureCandidate) {
  const locked = await request(`/api/v1/core/tasks/${futureCandidate.task.id}/complete`, {
    method: 'PATCH', headers, body: JSON.stringify({ feedback: 'EASY' }),
  });
  assert.equal(locked.response.status, 423);
}

const adapted = await request(`/api/v1/goals/${goal.id}/re-adapt`, {
  method: 'POST', headers,
  body: JSON.stringify({ missedDays: 2, reason: 'College examinations', currentPaceHours: 2 }),
});
assert.equal(adapted.response.status, 200);
assert.equal(adapted.data.goal.dailyHours, 2);
const adaptedPending = adapted.data.goal.roadmap.milestones
  .flatMap((item) => item.dailyTasks)
  .filter((item) => !item.isCompleted)
  .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate));
const minutesByDate = adaptedPending.reduce((totals, item) => {
  const key = new Date(item.scheduledDate).toISOString().slice(0, 10);
  totals[key] = (totals[key] || 0) + item.estimatedMins;
  return totals;
}, {});
assert.ok(Object.values(minutesByDate).every((minutes) => minutes <= 120 || Object.keys(minutesByDate).length === 1));
if (adaptedPending.length) {
  assert.equal(
    new Date(adapted.data.goal.targetDate).toISOString().slice(0, 10),
    new Date(adaptedPending.at(-1).scheduledDate).toISOString().slice(0, 10)
  );
}

const invalidNotification = await request('/api/v1/notifications/enqueue', {
  method: 'POST', headers, body: JSON.stringify({ channel: 'SMS', type: 'DAILY_REMINDER' }),
});
assert.equal(invalidNotification.response.status, 400);

let notificationJobId = null;
if (process.env.RUN_NOTIFICATION_DELIVERY === '1') {
  assert.ok(process.env.TEST_NOTIFICATION_EMAIL, 'TEST_NOTIFICATION_EMAIL is required for live notification verification');
  const deliveryEmail = process.env.TEST_NOTIFICATION_EMAIL.trim().toLowerCase();
  const deliveryAccount = await request('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: deliveryEmail, name: 'Delivery Test', password: crypto.randomUUID() }),
  });
  assert.equal(deliveryAccount.response.status, 201, 'Use an unused inbox address for delivery verification');
  const queued = await request('/api/v1/notifications/enqueue', {
    method: 'POST', headers: { authorization: `Bearer ${deliveryAccount.data.token}` },
    body: JSON.stringify({
      channel: 'EMAIL', recipient: process.env.TEST_NOTIFICATION_EMAIL, type: 'DAILY_REMINDER',
      payload: { taskTitle: task.title, estimatedMins: task.estimatedMins, resourceUrl: task.resourceUrl },
    }),
  });
  assert.equal(queued.response.status, 202);
  assert.ok(queued.data.jobId);
  notificationJobId = queued.data.jobId;
}

const queueStatus = await request('/api/v1/notifications/queue-status', { headers });
assert.equal(queueStatus.response.status, 200);

if (process.env.RUN_LIVE_AI === '1') {
  const generated = await request('/api/v1/goals/generate', {
    method: 'POST', headers, timeout: 180_000,
    body: JSON.stringify({
      goalTitle: `Learn accessible React testing ${Date.now()}`,
      targetDays: 3, dailyHours: 0.5, skillLevel: 'Intermediate',
    }),
  });
  assert.equal(generated.response.status, 201);
  assert.ok(generated.data.goal?.roadmap?.milestones?.length > 0);
  assert.ok(generated.data.agentTrace?.length >= 4);
  const generatedTasks = generated.data.goal.roadmap.milestones.flatMap((item) => item.dailyTasks);
  assert.ok(generatedTasks.every((item) => item.documentationUrl && item.videoUrl));
  const cachedResponse = await fetch(`${aiUrl}/ai/v1/roadmap/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      goalTitle: generated.data.goal.title,
      targetDays: 3,
      dailyHours: 0.5,
      skillLevel: 'Intermediate',
    }),
  });
  const cachedData = await cachedResponse.json();
  assert.equal(cachedResponse.status, 200);
  assert.equal(cachedData.cached, true);
  cacheHitVerified = true;
}

console.log(JSON.stringify({
  status: 'PASS',
  goalId: goal.id,
  completedTaskId: task.id,
  notificationJobId,
  queue: queueStatus.data.metrics,
  liveAi: process.env.RUN_LIVE_AI === '1',
  cacheHitVerified,
}, null, 2));
