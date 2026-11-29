import React from 'react';
import { Compass, LogIn } from 'lucide-react';

export default function PublicNavbar({ onSignIn }) {
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-background/88 backdrop-blur-xl border-b border-outline-variant/45">
      <div className="h-18 md:h-20 w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-primary text-white grid place-items-center">
            <Compass className="w-4.5 h-4.5" />
          </span>
          <span className="font-headline text-xl tracking-[-0.03em] text-on-surface">PathPilot</span>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/55 bg-white/75 text-sm font-bold text-primary hover:bg-white transition-colors"
        >
          <LogIn className="w-4 h-4" />
          Sign in
        </button>
      </div>
    </header>
  );
}
