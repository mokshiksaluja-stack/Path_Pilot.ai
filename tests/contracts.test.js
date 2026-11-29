const test = require('node:test');
const assert = require('node:assert/strict');
const { renderTemplate } = require('../notification-worker/src/templates/notificationTemplates');
const { runDailyReminderSweep } = require('../notification-worker/src/services/reminderSweepService');

const payload = {
  userName: 'Alex',
  taskTitle: 'Practice React state',
  estimatedMins: 25,
  currentStreak: 4,
  resourceUrl: 'https://react.dev',
  milestoneTitle: 'React foundations',
  goalTitle: 'Learn React',
  missedDays: 2,
};

for (const type of ['DAILY_REMINDER', 'STREAK_DANGER', 'MILESTONE_COMPLETED', 'SCHEDULE_ADAPTED']) {
  test(`${type} renders email and WhatsApp contracts`, () => {
    const email = renderTemplate(type, 'EMAIL', payload);
    const whatsapp = renderTemplate(type, 'WHATSAPP', payload);
    assert.equal(typeof email.subject, 'string');
    assert.equal(typeof email.body, 'string');
    assert.ok(email.subject.length > 3);
    assert.equal(typeof whatsapp, 'string');
    assert.ok(whatsapp.length > 10);
  });
}

test('unsupported notification channel is rejected', () => {
  assert.throws(() => renderTemplate('DAILY_REMINDER', 'SMS', payload), /Unsupported channel/);
});

test('daily reminder sweep queues one idempotent email per candidate', async () => {
  const originalFetch = global.fetch;
  const queued = [];
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      data: [{
        userId: 'user-1', userName: 'New Learner', userEmail: 'learner@example.com',
        taskTitle: 'Review load balancing', estimatedMins: 25, currentStreak: 0,
      }],
    }),
  });
  const fakeQueue = {
    add: async (name, data, options) => {
      queued.push({ name, data, options });
      return { id: options.jobId };
    },
  };

  try {
    const result = await runDailyReminderSweep(fakeQueue, new Date('2026-11-29T03:30:00.000Z'));
    assert.equal(result.queued, 1);
    assert.equal(queued[0].name, 'DAILY_REMINDER');
    assert.equal(queued[0].data.channel, 'EMAIL');
    assert.equal(queued[0].options.jobId, 'daily-email-user-1-2026-11-29');
  } finally {
    global.fetch = originalFetch;
  }
});
