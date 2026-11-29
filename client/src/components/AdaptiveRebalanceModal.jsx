import React, { useState } from 'react';
import { 
  X, RefreshCw, Calendar, ArrowRight, ShieldCheck, AlertCircle, 
  Sparkles, CheckCircle2, Clock 
} from 'lucide-react';
import { aiService } from '../services/api';

export default function AdaptiveRebalanceModal({ 
  isOpen, 
  onClose, 
  roadmap, 
  onApplyRebalance 
}) {
  const [missedDays, setMissedDays] = useState(3);
  const [paceHours, setPaceHours] = useState(2.0);
  const [reason, setReason] = useState('Exams & College Midterms');
  const [loading, setLoading] = useState(false);
  const [adaptationResult, setAdaptationResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleRebalance = async () => {
    if (!roadmap?.persisted) {
      setError('Generate a personalized roadmap before applying a saved schedule shift.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Build remaining milestones payload
      const remainingMilestones = (roadmap?.milestones || []).map((m) => ({
        milestoneId: m.id || m.title,
        title: m.title,
        pendingTasksCount: (m.dailyTasks || []).filter((t) => !t.isCompleted).length,
      }));

      const res = await aiService.readaptSchedule({
        goalId: roadmap?.goalId || 'demo-goal-id',
        originalTargetDays: roadmap?.totalDays || 30,
        completedDays: 7,
        missedDays: parseInt(missedDays, 10),
        reason,
        currentPaceHours: parseFloat(paceHours),
        remainingMilestones,
      });

      setAdaptationResult(res);
      if (onApplyRebalance) onApplyRebalance(res);
    } catch (err) {
      console.error('Failed to readapt schedule:', err);
      setError(err.response?.data?.message || err.response?.data?.detail || 'Schedule adaptation failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-2xl border border-outline-variant/60 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-tertiary" />
            </div>
            <div>
              <h3 className="font-headline font-bold text-lg text-on-surface">Adaptive Schedule Shift</h3>
              <p className="text-xs text-on-surface-variant">The Anti-Abandonment Engine • Zero Guilt Recalibration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close schedule shift dialog"
            className="w-8 h-8 rounded-full bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        {!adaptationResult ? (
          <div className="mt-6 space-y-5">
            <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/40 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Life happened and you missed study days? Don't restart from Day 1. PathPilot's LangGraph agent will recalculate future uncompleted tasks across your remaining timeline while preserving 100% of your completed tasks.
              </p>
            </div>

            {/* Missed Days Selector */}
            <div>
              <label className="block text-xs font-bold font-headline text-on-surface mb-1.5">
                How many days did you miss?
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 5].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setMissedDays(days)}
                    className={`py-2.5 rounded-xl text-xs font-bold font-headline border transition-all ${
                      missedDays === days
                        ? 'bg-primary-fixed text-primary border-primary shadow-tactile'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    {days} {days === 1 ? 'Day' : 'Days'}
                  </button>
                ))}
              </div>
            </div>

            {/* Daily Bandwidth Selector */}
            <div>
              <label className="block text-xs font-bold font-headline text-on-surface mb-1.5">
                What daily time can you commit moving forward?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[1.0, 1.5, 2.0].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setPaceHours(hrs)}
                    className={`py-2.5 rounded-xl text-xs font-bold font-headline border transition-all ${
                      paceHours === hrs
                        ? 'bg-primary-fixed text-primary border-primary shadow-tactile'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    {hrs} hrs/day
                  </button>
                ))}
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-xs font-bold font-headline text-on-surface mb-1.5">
                Primary context / reason
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Exams, illness, work travel"
                required
                minLength={5}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface focus:outline-none focus:border-primary font-body"
              />
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-error-container text-error text-xs flex items-start gap-2 border border-error/30">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Trigger Button */}
            <div className="pt-2">
              <button
                onClick={handleRebalance}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary text-white font-headline font-bold text-xs sm:text-sm shadow-primary-glow hover:bg-primary-container transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Recalculating with Gemini & LangGraph...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Apply Adaptive Schedule Shift</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Adaptation Result View */
          <div className="mt-6 space-y-5">
            <div className="p-4 rounded-xl bg-secondary-container/30 border border-secondary/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
              <div>
                <h4 className="font-headline font-bold text-xs sm:text-sm text-secondary">
                  Schedule Successfully Recalibrated!
                </h4>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {adaptationResult.recoveryPlan?.explanation || 'Future uncompleted micro-tasks have been smoothly redistributed across your remaining timeline.'}
                </p>
              </div>
            </div>

            {/* Metrics Before vs After */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40">
                <span className="text-[11px] font-semibold text-outline uppercase tracking-wider">Before Shift</span>
                <p className="text-lg font-headline font-bold text-on-surface mt-1">
                  {adaptationResult.recoveryPlan?.originalTotalDays || 30} Days
                </p>
                <p className="text-[11px] text-error font-medium">3 days overloaded</p>
              </div>
              <div className="p-3.5 rounded-xl bg-primary-fixed/30 border border-primary/30">
                <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">Calibrated Timeline</span>
                <p className="text-lg font-headline font-bold text-primary mt-1">
                  {adaptationResult.recoveryPlan?.adjustedTotalDays || 33} Days
                </p>
                <p className="text-[11px] text-secondary font-medium">Smooth, sustainable pace</p>
              </div>
            </div>

            {/* Apply Schedule Button */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setAdaptationResult(null)}
                className="px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-bold text-on-surface border border-outline-variant/40 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleApply}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white font-headline font-bold text-xs sm:text-sm shadow-primary-glow hover:bg-primary-container transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>View Updated Schedule</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
