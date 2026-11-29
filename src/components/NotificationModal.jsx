import React, { useState, useEffect } from 'react';
import { 
  X, Bell, Mail, MessageSquare, Send, CheckCircle2, 
  AlertCircle, RefreshCw, Server, Zap 
} from 'lucide-react';
import { notificationService } from '../services/api';

export default function NotificationModal({ isOpen, onClose, currentTask }) {
  const [channel, setChannel] = useState('EMAIL');
  const [recipient, setRecipient] = useState('');
  const [notifType, setNotifType] = useState('DAILY_REMINDER');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [queueMetrics, setQueueMetrics] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchQueueStatus();
    }
  }, [isOpen]);

  const fetchQueueStatus = async () => {
    try {
      const res = await notificationService.getQueueStatus();
      if (res?.metrics) {
        setQueueMetrics(res.metrics);
      }
    } catch (err) {
      console.warn('Queue status lookup warning:', err);
      setQueueMetrics(null);
    }
  };

  if (!isOpen) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!recipient.trim() || loading) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      const payload = {
        taskTitle: currentTask?.title || "JSX Components & State Architecture",
        estimatedMins: currentTask?.estimatedMins || 25,
        streakDays: 3,
        resourceUrl: currentTask?.documentationUrl || currentTask?.resourceUrl || "https://pathpilot.ai/dashboard",
      };

      const res = await notificationService.enqueueNudge({
        channel,
        recipient: recipient.trim(),
        type: notifType,
        payload,
      });

      setStatusMsg({
        type: 'success',
        text: `Job #${res?.jobId} was queued for ${channel === 'EMAIL' ? 'email' : 'WhatsApp'} delivery.`,
      });

      // Refresh metrics after 1.5s
      setTimeout(fetchQueueStatus, 1500);
    } catch (err) {
      console.error('Failed to enqueue notification:', err);
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'The notification could not be queued. Check the worker and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-2xl border border-outline-variant/60 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-headline text-2xl text-on-surface">Send a gentle reminder</h3>
              <p className="text-xs text-on-surface-variant">Choose where today’s learning nudge should arrive.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close notification dialog"
            className="w-8 h-8 rounded-full bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live BullMQ Queue Metrics Bar */}
        <div className="mt-5 p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-on-surface">
            <Server className="w-3.5 h-3.5 text-primary" />
            <span>Reminder service</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="text-secondary font-bold">✓ {queueMetrics?.completed ?? '—'} processed</span>
            <span className="text-outline">•</span>
            <span className="text-on-surface-variant">{queueMetrics?.waiting ?? 0} Wait</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSend} className="mt-5 space-y-4">
          
          {/* Channel selector (Email / WhatsApp) */}
          <div>
            <label className="block text-xs font-bold font-headline text-on-surface mb-1.5">
              Select Delivery Channel
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setChannel('EMAIL');
                  setRecipient('');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold font-headline border flex items-center justify-center gap-2 transition-all ${
                  channel === 'EMAIL'
                    ? 'bg-primary-fixed text-primary border-primary shadow-tactile'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setChannel('WHATSAPP');
                  setRecipient('');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold font-headline border flex items-center justify-center gap-2 transition-all ${
                  channel === 'WHATSAPP'
                    ? 'bg-secondary-container text-secondary border-secondary shadow-tactile'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>

          {channel === 'WHATSAPP' && (
            <p className="text-[11px] leading-5 text-on-surface-variant bg-surface-container-low rounded-xl px-3 py-2.5">
              WhatsApp sends through Meta Cloud API when credentials are configured. In local development it is clearly recorded as a simulation.
            </p>
          )}

          {/* Recipient Address */}
          <div>
            <label className="block text-xs font-bold font-headline text-on-surface mb-1.5">
              {channel === 'EMAIL' ? 'Recipient Email Address' : 'Recipient Phone Number'}
            </label>
            <input
              type={channel === 'EMAIL' ? 'email' : 'tel'}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder={channel === 'EMAIL' ? 'name@example.com' : '+1234567890'}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface focus:outline-none focus:border-primary font-body"
            />
          </div>

          {/* Notification Type */}
          <div>
            <label className="block text-xs font-bold font-headline text-on-surface mb-1.5">
              Nudge Template
            </label>
            <select
              value={notifType}
              onChange={(e) => setNotifType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary cursor-pointer font-headline"
            >
              <option value="DAILY_REMINDER">🎯 Daily Micro-Task Reminder</option>
              <option value="STREAK_DANGER">⚠️ Streak Danger Warning (24h Inactivity)</option>
              <option value="MILESTONE_COMPLETED">🏆 Milestone Celebration</option>
              <option value="SCHEDULE_ADAPTED">🔄 Adaptive Schedule Shift Confirmation</option>
            </select>
          </div>

          {/* Status Message */}
          {statusMsg && (
            <div className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
              statusMsg.type === 'success' 
                ? 'bg-secondary-container/40 text-secondary border border-secondary/30' 
                : 'bg-error-container text-error border border-error/30'
            }`}>
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{statusMsg.text}</span>
            </div>
          )}

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-primary text-white font-headline font-bold text-xs sm:text-sm shadow-primary-glow hover:bg-primary-container transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Queuing reminder…</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Queue reminder</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
