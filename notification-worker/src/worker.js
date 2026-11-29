require('dotenv').config();
const { Queue, Worker } = require('bullmq');
const { connectionConfig } = require('./config/redis');
const notificationService = require('./services/notificationService');
const { runDailyReminderSweep } = require('./services/reminderSweepService');

const QUEUE_NAME = process.env.QUEUE_NAME || 'daily_reminder_queue';
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY || '5', 10);
const notificationQueue = new Queue(QUEUE_NAME, { connection: connectionConfig });

console.log('====================================================');
console.log(`🤖 [Notification Worker] Booting worker process...`);
console.log(`📡 Listening on BullMQ Queue: "${QUEUE_NAME}"`);
console.log(`⚙️  Concurrency Level: ${CONCURRENCY}`);
console.log('====================================================');

/**
 * BullMQ Notification Worker
 * Processes background study nudges, streak danger alerts, and milestone events.
 */
const worker = new Worker(
  QUEUE_NAME,
  async (job) => {
    console.log(`\n📥 [Worker] Processing Job ID: ${job.id} | Name: "${job.name}" | Attempt: ${job.attemptsMade + 1}`);
    if (job.name === 'DAILY_REMINDER_SWEEP') {
      return runDailyReminderSweep(notificationQueue);
    }
    const result = await notificationService.processNotification(job.data, job.id);
    return result;
  },
  {
    connection: connectionConfig,
    concurrency: CONCURRENCY,
    limiter: {
      max: 20,
      duration: 1000, // Maximum 20 dispatches per second to protect external rate limits
    },
  }
);

// Event Listeners
worker.on('active', (job) => {
  console.log(`⚡ [Worker] Job ${job.id} is now ACTIVE on queue "${QUEUE_NAME}"`);
});

worker.on('completed', (job, returnvalue) => {
  console.log(`✅ [Worker] Job ${job.id} COMPLETED successfully. Channel: ${returnvalue.channel}`);
});

worker.on('failed', (job, err) => {
  console.error(`❌ [Worker] Job ${job?.id} FAILED: ${err.message}`);
});

worker.on('error', (err) => {
  console.error(`💥 [Worker] Fatal error on queue worker: ${err.message}`);
});

// Graceful Shutdown
async function shutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Closing BullMQ worker gracefully...`);
  try {
    await worker.close();
    await notificationQueue.close();
    console.log('💤 Worker closed cleanly. Exiting process.');
    process.exit(0);
  } catch (err) {
    console.error('Error during worker shutdown:', err.message);
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = worker;
