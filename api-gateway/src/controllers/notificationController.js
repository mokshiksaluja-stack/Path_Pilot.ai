const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const QUEUE_NAME = process.env.NOTIFICATION_QUEUE_NAME || 'daily_reminder_queue';

let notificationQueue;
function getNotificationQueue() {
  if (!notificationQueue) {
    const { Queue } = require('bullmq');
    notificationQueue = new Queue(QUEUE_NAME, {
      connection: { host: REDIS_HOST, port: REDIS_PORT, maxRetriesPerRequest: null },
    });
  }
  return notificationQueue;
}

/**
 * Notification Gateway Controller
 * Enqueues asynchronous reminder and alert jobs into BullMQ.
 */
class NotificationController {
  /**
   * POST /api/v1/notifications/enqueue
   */
  async enqueueNotification(req, res, next) {
    try {
      const {
        type = 'DAILY_REMINDER',
        channel = 'EMAIL',
        userId,
        userName,
        userEmail,
        userPhone,
        taskTitle,
        estimatedMins,
        currentStreak,
        resourceUrl,
        recipient,
        payload = {},
      } = req.body;

      const normalizedChannel = String(channel).toUpperCase();
      const allowedChannels = ['EMAIL', 'WHATSAPP'];
      const allowedTypes = ['DAILY_REMINDER', 'STREAK_DANGER', 'MILESTONE_COMPLETED', 'SCHEDULE_ADAPTED'];
      if (!allowedChannels.includes(normalizedChannel) || !allowedTypes.includes(type)) {
        return res.status(400).json({ success: false, message: 'Unsupported notification channel or type' });
      }
      if (normalizedChannel === 'WHATSAPP' && !(recipient || userPhone)) {
        return res.status(400).json({ success: false, message: 'A WhatsApp recipient is required' });
      }

      const targetUserId = userId || req.user?.id || '97bf8b88-5ad7-44eb-a935-81ea1ee996b1';
      const targetUserName = userName || req.user?.name || 'Alex Developer';
      const targetUserEmail = userEmail || req.user?.email || 'alex@pathpilot.ai';

      const job = await getNotificationQueue().add(
        type,
        {
          type,
          channel: normalizedChannel,
          userId: targetUserId,
          userName: targetUserName,
          userEmail: normalizedChannel === 'EMAIL' ? (recipient || targetUserEmail) : targetUserEmail,
          userPhone: normalizedChannel === 'WHATSAPP' ? (recipient || userPhone) : userPhone,
          taskTitle: taskTitle || payload.taskTitle || 'Complete your daily learning goal',
          estimatedMins: estimatedMins || payload.estimatedMins || 30,
          currentStreak: currentStreak || payload.currentStreak || payload.streakDays || 0,
          resourceUrl: resourceUrl || payload.resourceUrl || 'https://pathpilot.ai/dashboard',
          milestoneTitle: payload.milestoneTitle,
          goalTitle: payload.goalTitle,
          missedDays: payload.missedDays,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        }
      );

      return res.status(202).json({
        success: true,
        message: `Notification job queued successfully in '${QUEUE_NAME}'`,
        jobId: job.id,
        jobName: job.name,
        channel: normalizedChannel,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/notifications/queue-status
   */
  async getQueueStatus(req, res, next) {
    try {
      const [waiting, active, completed, failed] = await Promise.all([
        getNotificationQueue().getWaitingCount(),
        getNotificationQueue().getActiveCount(),
        getNotificationQueue().getCompletedCount(),
        getNotificationQueue().getFailedCount(),
      ]);

      return res.status(200).json({
        success: true,
        queue: QUEUE_NAME,
        metrics: {
          waiting,
          active,
          completed,
          failed,
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new NotificationController();
