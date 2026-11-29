const redis = require('../config/redis');
const QUEUE_NAME = process.env.NOTIFICATION_QUEUE_NAME || 'daily_reminder_queue';

let notificationQueue;
function getNotificationQueue() {
  if (!notificationQueue) {
    const { Queue } = require('bullmq');
    notificationQueue = new Queue(QUEUE_NAME, {
      connection: redis,
    });
    notificationQueue.on('error', (err) => console.error('Notification queue error:', err.name));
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
      const production = process.env.NODE_ENV === 'production';
      const allowedChannels = ['EMAIL', 'WHATSAPP'];
      const allowedTypes = ['DAILY_REMINDER', 'STREAK_DANGER', 'MILESTONE_COMPLETED', 'SCHEDULE_ADAPTED'];
      if (!allowedChannels.includes(normalizedChannel) || !allowedTypes.includes(type)) {
        return res.status(400).json({ success: false, message: 'Unsupported notification channel or type' });
      }
      if (production && normalizedChannel === 'EMAIL' &&
          [recipient, userEmail].some((address) =>
            address && String(address).trim().toLowerCase() !== req.user.email)) {
        return res.status(403).json({ success: false, message: 'Send reminders to your account email' });
      }
      if (production && normalizedChannel === 'WHATSAPP') {
        return res.status(400).json({ success: false, message: 'WhatsApp is unavailable in production' });
      }
      if (normalizedChannel === 'WHATSAPP' && !(recipient || userPhone)) {
        return res.status(400).json({ success: false, message: 'A WhatsApp recipient is required' });
      }

      const targetUserId = req.user?.id || userId;
      const targetUserName = userName || req.user?.name || 'Alex Developer';
      const targetUserEmail = userEmail || req.user?.email || 'alex@pathpilot.ai';

      const job = await getNotificationQueue().add(
        type,
        {
          type,
          channel: normalizedChannel,
          userId: targetUserId,
          userName: targetUserName,
          userEmail: production ? req.user.email : (recipient || targetUserEmail),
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
          removeOnComplete: { age: 86400, count: 1000 },
          removeOnFail: { age: 604800, count: 5000 },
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
