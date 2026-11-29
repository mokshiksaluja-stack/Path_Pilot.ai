const CORE_SERVICE_URL = process.env.CORE_SERVICE_URL || 'http://localhost:5002';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || 'pathpilot-local-internal-token';

async function runDailyReminderSweep(notificationQueue, runDate = new Date()) {
  const response = await fetch(`${CORE_SERVICE_URL}/api/v1/core/internal/reminders/daily`, {
    signal: AbortSignal.timeout(10000),
    headers: { 'x-internal-service-token': INTERNAL_SERVICE_TOKEN },
  });
  if (!response.ok) {
    throw new Error(`Core reminder lookup failed with HTTP ${response.status}`);
  }

  const result = await response.json();
  const candidates = result.data || [];
  const dateKey = runDate.toISOString().slice(0, 10);
  const queued = [];

  for (const candidate of candidates) {
    const job = await notificationQueue.add('DAILY_REMINDER', {
      type: 'DAILY_REMINDER',
      channel: 'EMAIL',
      ...candidate,
    }, {
      jobId: `daily-email-${candidate.userId}-${dateKey}`,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: { age: 172800, count: 5000 },
      removeOnFail: { age: 604800 },
    });
    queued.push(job.id);
  }

  return { success: true, candidates: candidates.length, queued: queued.length, jobIds: queued };
}

module.exports = { runDailyReminderSweep };
