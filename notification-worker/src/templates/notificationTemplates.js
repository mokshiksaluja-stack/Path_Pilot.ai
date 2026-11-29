/**
 * Notification Templates for PathPilot AI Student Engagement.
 * Supports EMAIL and WHATSAPP / PUSH channels.
 */

const templates = {
  DAILY_REMINDER: {
    email: (data) => ({
      subject: `🎯 Today's Micro-Task: ${data.taskTitle || 'Keep your momentum going!'}`,
      body: `Hi ${data.userName || 'Learner'},

Here is your actionable micro-task for today:
📌 Task: ${data.taskTitle}
⏱️ Estimated Time: ${data.estimatedMins || 30} minutes
🔥 Current Streak: ${data.currentStreak || 0} Days
🔗 Learn Here: ${data.resourceUrl || 'https://pathpilot.ai/dashboard'}

Remember, consistency beats intensity. Take 30 minutes today to level up!

Best,
The PathPilot AI Team`,
    }),
    whatsapp: (data) =>
      `🔥 *PathPilot Daily Nudge*\n\nHi ${data.userName || 'Learner'}! Today's task: *${data.taskTitle}* (${data.estimatedMins || 30}m).\nKeep your ${data.currentStreak || 0}-day streak alive! 🚀\n👉 ${data.resourceUrl || 'https://pathpilot.ai/dashboard'}`,
  },

  STREAK_DANGER: {
    email: (data) => ({
      subject: `⚠️ Don't lose your ${data.currentStreak}-day streak, ${data.userName || 'Learner'}!`,
      body: `Hey ${data.userName || 'Learner'},

Your ${data.currentStreak}-day study streak is at risk of resetting at midnight!
All it takes is completing 1 micro-task today: "${data.taskTitle || 'Today\'s Task'}".

Jump in before midnight: https://pathpilot.ai/dashboard

Keep the fire burning! 🔥`,
    }),
    whatsapp: (data) =>
      `⚠️ *Streak Warning!*\n${data.userName}, your *${data.currentStreak}-day streak* is at risk of expiring at midnight!\nComplete your task today: *${data.taskTitle}*\n👉 https://pathpilot.ai/dashboard`,
  },

  MILESTONE_COMPLETED: {
    email: (data) => ({
      subject: `🎉 Congratulations! You completed: ${data.milestoneTitle}`,
      body: `Way to go, ${data.userName || 'Learner'}!

You just completed all tasks in "${data.milestoneTitle}".
You are making tremendous progress toward your goal: "${data.goalTitle}".

Check out your updated roadmap: https://pathpilot.ai/dashboard`,
    }),
    whatsapp: (data) =>
      `🎉 *Milestone Unlocked!* Awesome job ${data.userName}, you completed *${data.milestoneTitle}*! Check your progress on PathPilot AI: https://pathpilot.ai/dashboard`,
  },

  SCHEDULE_ADAPTED: {
    email: (data) => ({
      subject: `🔄 Your roadmap has been smoothly rebalanced!`,
      body: `Hi ${data.userName || 'Learner'},

We've recalculated your remaining tasks after ${data.missedDays || 1} missed day(s).
No stress — your historical achievements remain locked, and your upcoming micro-tasks are evenly distributed.

View your adjusted schedule: https://pathpilot.ai/dashboard`,
    }),
    whatsapp: (data) =>
      `🔄 *Roadmap Rebalanced!* We adjusted your remaining schedule for ${data.missedDays || 1} missed days. Ready to jump back in? 👉 https://pathpilot.ai/dashboard`,
  },
};

function renderTemplate(type, channel, data) {
  const typeTemplates = templates[type] || templates.DAILY_REMINDER;
  const channelRenderer = typeTemplates[channel.toLowerCase()];

  if (!channelRenderer) {
    throw new Error(`Unsupported channel '${channel}' for notification type '${type}'`);
  }

  return channelRenderer(data);
}

module.exports = {
  templates,
  renderTemplate,
};

