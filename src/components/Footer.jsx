import React from 'react';
import { CheckCircle2, Compass } from 'lucide-react';

export default function Footer({ systemHealth }) {
  const healthy = systemHealth?.status === 'HEALTHY';
  return (
    <footer className="border-t border-outline-variant/45 py-8 bg-white/35">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
        <div className="flex items-center gap-2"><span className="w-7 h-7 rounded-lg bg-primary text-white grid place-items-center"><Compass className="w-3.5 h-3.5" /></span><strong className="font-headline text-on-surface">PathPilot</strong><span>Quiet progress, every day.</span></div>
        <span className={`inline-flex items-center gap-1.5 ${healthy ? 'text-secondary' : 'text-outline'}`}><CheckCircle2 className="w-3.5 h-3.5" />{healthy ? 'All learning services ready' : 'Checking learning services'}</span>
      </div>
    </footer>
  );
}
