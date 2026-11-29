import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, Clock3, Flag, LockKeyhole, Play, Sparkles } from 'lucide-react';

const EXAMPLES = [
  ['Learn React from scratch', '30', '1', 'Beginner'],
  ['Prepare for a data analyst role', '60', '1.5', 'Beginner'],
  ['Build production-ready Node APIs', '30', '2', 'Intermediate'],
];

export default function LandingHero({ onGenerate, isGenerating }) {
  const [goal, setGoal] = useState('');
  const [bandwidth, setBandwidth] = useState('1');
  const [targetDays, setTargetDays] = useState('30');
  const [skillLevel, setSkillLevel] = useState('Beginner');

  const submit = (event) => {
    event.preventDefault();
    if (!goal.trim() || isGenerating) return;
    onGenerate({
      goalTitle: goal.trim(),
      targetDays: Number(targetDays),
      dailyHours: Number(bandwidth),
      skillLevel,
    });
  };

  return (
    <main className="relative overflow-hidden pt-28 md:pt-32 pb-20">
      <div className="absolute inset-x-0 top-0 h-[540px] bg-[radial-gradient(circle_at_78%_18%,rgba(202,224,209,0.72),transparent_34%),radial-gradient(circle_at_18%_20%,rgba(244,218,199,0.52),transparent_30%)] pointer-events-none" />

      <section className="relative w-full max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-10 grid lg:grid-cols-[1.05fr_.95fr] gap-12 lg:gap-16 items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase text-primary/75 mb-7">
            <span className="w-8 h-px bg-primary/50" />
            Learning without the overwhelm
          </div>
          <h1 className="font-headline text-[2.85rem] sm:text-6xl lg:text-[4.4rem] leading-[1.02] tracking-[-0.045em] text-on-surface max-w-3xl">
            A clear path.<br />
            <span className="italic font-normal text-primary-container">One good day</span> at a time.
          </h1>
          <p className="mt-6 text-base sm:text-lg leading-8 text-on-surface-variant max-w-xl">
            Tell PathPilot what you want to learn. It shapes the curriculum, opens only today’s work, and quietly adapts the rest when life changes.
          </p>

          <form onSubmit={submit} className="mt-9 bg-white rounded-[1.6rem] p-3 sm:p-4 shadow-[0_22px_70px_rgba(35,51,47,0.10)] border border-outline-variant/55 max-w-2xl">
            <label className="flex items-center gap-3 px-3 py-2">
              <Flag className="w-5 h-5 text-primary shrink-0" />
              <span className="sr-only">What do you want to learn?</span>
              <input
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                placeholder="What do you want to become confident at?"
                className="w-full bg-transparent text-base sm:text-lg text-on-surface placeholder:text-outline focus:outline-none"
                minLength={3}
                required
                disabled={isGenerating}
              />
            </label>

            <div className="mt-2 pt-3 border-t border-outline-variant/45 grid grid-cols-2 sm:flex gap-2">
              <select aria-label="Duration" value={targetDays} onChange={(e) => setTargetDays(e.target.value)} className="calm-select">
                <option value="14">14 days</option>
                <option value="30">30 days</option>
                <option value="60">60 days</option>
              </select>
              <select aria-label="Daily time" value={bandwidth} onChange={(e) => setBandwidth(e.target.value)} className="calm-select">
                <option value="0.5">30 min/day</option>
                <option value="1">1 hour/day</option>
                <option value="1.5">1.5 hours/day</option>
                <option value="2">2 hours/day</option>
              </select>
              <select aria-label="Skill level" value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} className="calm-select">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
              <button disabled={isGenerating} className="col-span-2 sm:ml-auto inline-flex items-center justify-center gap-2 bg-primary text-white rounded-xl px-5 py-3 text-sm font-bold hover:bg-primary-container disabled:opacity-60 transition-all">
                {isGenerating ? 'Building your path…' : 'Create my path'}
                {!isGenerating && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {EXAMPLES.map(([label, days, hours, level]) => (
              <button key={label} onClick={() => { setGoal(label); setTargetDays(days); setBandwidth(hours); setSkillLevel(level); }} className="text-xs text-on-surface-variant hover:text-primary px-3 py-1.5 rounded-full border border-outline-variant/60 bg-white/55 transition-colors">
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-md mx-auto lg:ml-auto w-full">
          <div className="absolute -inset-8 bg-white/30 blur-3xl rounded-full" />
          <div className="relative bg-[#fffefa] rounded-[2rem] p-6 sm:p-7 border border-white shadow-[0_30px_90px_rgba(38,59,52,0.15)] rotate-[1deg]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-primary/60">Today · Day 4</p>
                <h2 className="font-headline text-2xl mt-2 tracking-tight">A small, finishable day</h2>
              </div>
              <span className="w-11 h-11 rounded-full bg-primary flex items-center justify-center text-white"><Sparkles className="w-5 h-5" /></span>
            </div>

            <div className="mt-7 p-5 rounded-2xl bg-[#f0f5ef] border border-[#dbe7de]">
              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <span className="font-bold text-primary">Your focus</span>
                <span className="flex items-center gap-1"><Clock3 className="w-3.5 h-3.5" /> 35 min</span>
              </div>
              <h3 className="font-bold text-base mt-3">Build a controlled form</h3>
              <p className="text-sm leading-6 text-on-surface-variant mt-1">Create one input, manage its state, and explain why the UI stays in sync.</p>
              <div className="mt-4 flex gap-2">
                <span className="resource-chip"><Play className="w-3.5 h-3.5" /> Video</span>
                <span className="resource-chip"><BookOpen className="w-3.5 h-3.5" /> Read</span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-3 px-4 py-3 text-sm text-on-surface-variant"><Check className="w-4 h-4 text-secondary" /> Yesterday is safely complete</div>
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-surface-container-low text-sm text-outline"><LockKeyhole className="w-4 h-4" /> Tomorrow stays out of sight</div>
            </div>
          </div>
          <p className="relative mt-5 text-center text-xs text-on-surface-variant">No endless checklist. No guilt. Just the next useful step.</p>
        </div>
      </section>
    </main>
  );
}
