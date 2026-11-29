import React from 'react';
import { BookOpen, CheckCircle2, Layers3, Loader2, Route, ShieldCheck } from 'lucide-react';

const AGENTS = [
  [Route, 'Roadmap Architect', 'Shapes the milestones'],
  [Layers3, 'Task Decomposer', 'Builds each learning day'],
  [BookOpen, 'Resource Curator', 'Pairs reading and video'],
  [ShieldCheck, 'Schedule Reviewer', 'Checks pace and quality'],
];

export default function MultiAgentProgress({ isGenerating }) {
  if (!isGenerating) return null;
  return (
    <div className="fixed inset-0 z-50 bg-[#193b34]/35 backdrop-blur-sm grid place-items-center p-5" role="dialog" aria-modal="true" aria-label="Building your learning path">
      <div className="w-full max-w-lg bg-[#fffefa] rounded-[1.8rem] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start gap-3"><span className="w-11 h-11 rounded-2xl bg-primary text-white grid place-items-center"><Loader2 className="w-5 h-5 animate-spin" /></span><div><h2 className="font-headline text-2xl">Building a path you can trust</h2><p className="text-sm text-on-surface-variant mt-1">A fresh plan can take a minute. We only save it after every stage returns valid work.</p></div></div>
        <div className="mt-6 grid sm:grid-cols-2 gap-2.5">
          {AGENTS.map(([Icon, name, detail]) => <div key={name} className="rounded-xl bg-surface-container-low p-3.5 flex gap-3"><span className="w-8 h-8 rounded-lg bg-white grid place-items-center text-primary shrink-0"><Icon className="w-4 h-4" /></span><div><p className="text-xs font-bold">{name}</p><p className="text-[11px] text-on-surface-variant mt-0.5">{detail}</p></div></div>)}
        </div>
        <p className="mt-5 text-xs text-on-surface-variant flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-secondary" />The completed path will include an auditable agent report.</p>
      </div>
    </div>
  );
}
