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

test('notification worker supports ACL credentials and TLS in managed Redis URLs', () => {
  const originalUrl = process.env.REDIS_URL;
  process.env.REDIS_URL = 'rediss://worker:fake%40password@redis.example.test:6380/2';
  try {
    const { connectionConfig, redisClient } = require('../notification-worker/src/config/redis');
    assert.equal(connectionConfig.host, 'redis.example.test');
    assert.equal(connectionConfig.port, 6380);
    assert.equal(connectionConfig.username, 'worker');
    assert.equal(connectionConfig.password, 'fake@password');
    assert.equal(connectionConfig.db, 2);
    assert.deepEqual(connectionConfig.tls, {});
    redisClient.disconnect();
  } finally {
    if (originalUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = originalUrl;
  }
});

test('HTTPS email uses a stable idempotency key when BullMQ retries', async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.RESEND_API_KEY;
  const originalSender = process.env.EMAIL_FROM;
  process.env.RESEND_API_KEY = 'fake-key';
  process.env.EMAIL_FROM = 'PathPilot <learning@example.com>';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.headers['Idempotency-Key'], 'pathpilot/daily-email-123');
    assert.deepEqual(JSON.parse(options.body).to, ['learner@example.com']);
    return { ok: true, json: async () => ({ id: 'fake-email-id' }) };
  };
  try {
    const service = require('../notification-worker/src/services/notificationService');
    const receipt = await service.deliverEmail({
      to: 'learner@example.com', subject: 'Study today', body: 'Review load balancing',
      jobId: 'daily-email-123',
    });
    assert.equal(receipt.mode, 'LIVE_RESEND');
    assert.equal(receipt.messageId, 'fake-email-id');
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalKey;
    if (originalSender === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalSender;
  }
});
