require('dotenv').config();
const { Queue } = require('bullmq');
const { connectionConfig } = require('./config/redis');

const QUEUE_NAME = process.env.QUEUE_NAME || 'daily_reminder_queue';
const DAILY_REMINDER_CRON = process.env.DAILY_REMINDER_CRON || '0 9 * * *';
const REMINDER_TIMEZONE = process.env.REMINDER_TIMEZONE || 'Asia/Kolkata';

/**
 * BullMQ Notification Producer Queue
 */
const notificationQueue = new Queue(QUEUE_NAME, {
  connection: connectionConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000, // 1s, 2s, 4s...
    },
    removeOnComplete: {
      age: 3600, // keep completed jobs for 1 hour
      count: 1000,
    },
    removeOnFail: {
      age: 86400, // keep failed jobs for 24 hours
    },
  },
});

/**
 * Enqueue a Daily Micro-Task Reminder Job
 */
async function enqueueDailyReminder(payload) {
  return await notificationQueue.add('DAILY_REMINDER', {
    type: 'DAILY_REMINDER',
    channel: payload.channel || 'EMAIL',
    userId: payload.userId,
    userName: payload.userName,
    userEmail: payload.userEmail,
    userPhone: payload.userPhone,
    taskTitle: payload.taskTitle,
    estimatedMins: payload.estimatedMins,
    currentStreak: payload.currentStreak,
    resourceUrl: payload.resourceUrl,
  });
}

/**
 * Enqueue a Streak Danger Alert Job
 */
async function enqueueStreakAlert(payload) {
  return await notificationQueue.add('STREAK_DANGER', {
    type: 'STREAK_DANGER',
    channel: payload.channel || 'WHATSAPP',
    userId: payload.userId,
    userName: payload.userName,
    userEmail: payload.userEmail,
    userPhone: payload.userPhone,
    taskTitle: payload.taskTitle,
    currentStreak: payload.currentStreak,
  });
}

async function registerAutomaticDailyReminder() {
  const scheduler = await notificationQueue.upsertJobScheduler(
    'pathpilot-daily-email-reminders',
    { pattern: DAILY_REMINDER_CRON, tz: REMINDER_TIMEZONE },
    {
      name: 'DAILY_REMINDER_SWEEP',
      data: { type: 'DAILY_REMINDER_SWEEP', channel: 'EMAIL' },
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 172800, count: 100 },
        removeOnFail: { age: 604800 },
      },
    }
  );
  console.log(`⏰ [Scheduler] Daily email reminders registered: "${DAILY_REMINDER_CRON}" (${REMINDER_TIMEZONE})`);
  console.log(`📅 [Scheduler] Next BullMQ job: ${scheduler?.id || 'registered'}`);
  return scheduler;
}

/**
 * CLI Test Runner: Enqueues sample test jobs when run directly
 */
async function runTestEnqueuer() {
  console.log('🚀 [Scheduler CLI] Enqueuing test notification jobs to BullMQ...');

  const demoUserId = '97bf8b88-5ad7-44eb-a935-81ea1ee996b1'; // Alex Developer

  // Job 1: Daily Study Nudge via Email
  const job1 = await enqueueDailyReminder({
    userId: demoUserId,
    userName: 'Alex Developer',
    userEmail: 'alex@pathpilot.ai',
    channel: 'EMAIL',
    taskTitle: 'TypeScript Generics & Utility Types',
    estimatedMins: 30,
    currentStreak: 5,
    resourceUrl: 'https://www.typescriptlang.org/docs/handbook/2/generics.html',
  });
  console.log(`✅ [Job Enqueued] ID: ${job1.id} | Type: DAILY_REMINDER (EMAIL)`);

  // Job 2: Streak Danger Alert via WhatsApp
  const job2 = await enqueueStreakAlert({
    userId: demoUserId,
    userName: 'Alex Developer',
    userPhone: '+1-555-019-2834',
    channel: 'WHATSAPP',
    taskTitle: 'TanStack Query Optimistic Updates',
    currentStreak: 5,
  });
  console.log(`✅ [Job Enqueued] ID: ${job2.id} | Type: STREAK_DANGER (WHATSAPP)`);

  // Close queue connection when running as CLI
  await notificationQueue.close();
  console.log('🎉 [Scheduler CLI] All sample jobs enqueued successfully!');
  process.exit(0);
}

if (require.main === module) {
  const testMode = process.argv.includes('--test');
  const start = testMode ? runTestEnqueuer : registerAutomaticDailyReminder;
  start().catch((err) => {
    console.error('Error running test enqueuer:', err);
    process.exit(1);
  });

  if (!testMode) {
    const close = async (signal) => {
      console.log(`🛑 [Scheduler] ${signal}; closing Redis connection.`);
      await notificationQueue.close();
      process.exit(0);
    };
    process.on('SIGTERM', () => close('SIGTERM'));
    process.on('SIGINT', () => close('SIGINT'));
  }
}

module.exports = {
  notificationQueue,
  enqueueDailyReminder,
  enqueueStreakAlert,
  registerAutomaticDailyReminder,
};
