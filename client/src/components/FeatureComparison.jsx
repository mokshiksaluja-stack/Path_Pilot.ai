import React from 'react';
import { Ban, CheckCircle2, Frown, Sparkles, Layers, ShieldCheck, Zap } from 'lucide-react';

export default function FeatureComparison({ onTrySample }) {
  return (
    <section className="w-full py-16 bg-surface-container-low/60 relative border-t border-b border-outline-variant/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-primary uppercase tracking-widest font-headline">
            Resilience Engineering
          </span>
          <h2 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface mt-1">
            The Anti-Abandonment Engine
          </h2>
          <p className="text-sm text-on-surface-variant mt-2">
            Life happens. Missed 2 days for illness or exams? PathPilot recalibrates remaining tasks smoothly without erasing momentum or inducing shame.
          </p>
        </div>

        {/* Problem vs Solution Comparison Display */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Traditional Static Roadmaps (Failure Mode) */}
          <div className="lg:col-span-5 bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-tactile border border-outline-variant/50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-red-100 text-error flex items-center justify-center">
                    <Ban className="w-4 h-4" />
                  </div>
                  <h3 className="font-headline font-bold text-base text-on-surface">Static PDF / Notion Trackers</h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-error">
                  RIGID PLAN
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mt-2 leading-relaxed">
                Rigid day-by-day spreadsheets collapse when you miss a deadline. Unfinished tasks accumulate into an insurmountable backlog.
              </p>

              <div className="mt-6 space-y-2.5">
                <div className="p-3 rounded-xl bg-surface-container text-outline line-through flex items-center justify-between text-xs">
                  <span>Day 08: React Reconciliation Internals</span>
                  <span className="font-mono text-error font-bold text-[10px]">MISSED</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container text-outline line-through flex items-center justify-between text-xs">
                  <span>Day 09: Fiber Tree Rendering</span>
                  <span className="font-mono text-error font-bold text-[10px]">MISSED</span>
                </div>
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-on-surface flex items-center justify-between text-xs">
                  <span className="font-medium text-error">Day 10: Stacked Catch-Up (6 hrs required)</span>
                  <span className="font-mono text-error font-bold text-[10px]">OVERLOAD</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-4 flex items-center gap-2 text-error text-xs font-semibold border-t border-outline-variant/30">
              <Frown className="w-4 h-4" />
              <span>Result: Cognitive Overload &amp; Abandonment Spiral</span>
            </div>
          </div>

          {/* PathPilot Adaptive Recalibration (Success Mode) */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-tactile border-2 border-primary/40 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-2xl pointer-events-none"></div>

            <div>
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-secondary-container/60 text-secondary flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h3 className="font-headline font-bold text-base text-on-surface">PathPilot Adaptive StateGraph</h3>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-secondary-container text-secondary">
                  ADAPTIVE PLAN
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mt-2 leading-relaxed">
                When you fall behind, our LangGraph agent dynamically redistributes future tasks across the remaining days while keeping your completed milestones completely intact.
              </p>

              <div className="mt-6 space-y-2.5">
                <div className="p-3 rounded-xl bg-secondary-container/30 border border-secondary/30 text-on-surface flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-secondary" />
                    <span className="font-medium">Days 01–07: Foundations Completed</span>
                  </div>
                  <span className="font-mono text-secondary font-bold text-[10px]">PRESERVED</span>
                </div>

                <div className="p-3 rounded-xl bg-primary-fixed/30 border border-primary/30 text-on-surface flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-primary" />
                    <span>Days 08–09: Absorb Missed Tasks into Light 25m Sprints</span>
                  </div>
                  <span className="font-mono text-primary font-bold text-[10px]">RECALIBRATED</span>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low text-on-surface flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-secondary" />
                    <span>Days 10–30: Sustainable 1.5 hr/day Target Maintained</span>
                  </div>
                  <span className="font-mono text-secondary font-bold text-[10px]">ON TRACK</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-4 flex items-center justify-between border-t border-outline-variant/30 flex-wrap gap-2">
              <div className="flex items-center gap-2 text-secondary text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Result: Consistent daily habit without guilt or shame</span>
              </div>

              <button
                onClick={onTrySample}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Inspect Sample Curriculum →
              </button>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
