import React from 'react';
import { Bell, Compass, Flame, Home, LogOut, Map, SunMedium } from 'lucide-react';

const NAV = [
  { id: 'landing', label: 'Start', Icon: Home },
  { id: 'tasks', label: 'Today', Icon: SunMedium },
  { id: 'canvas', label: 'My path', Icon: Map },
];

export default function Navbar({ activeTab, setActiveTab, streak, onOpenNotifications, onLogout, user }) {
  const initials = (user?.name || 'Path Pilot').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-background/88 backdrop-blur-xl border-b border-outline-variant/45">
      <div className="h-18 md:h-20 w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-10 flex items-center justify-between gap-3">
        <button onClick={() => setActiveTab('landing')} className="flex items-center gap-2.5 group" aria-label="PathPilot home">
          <span className="w-9 h-9 rounded-xl bg-primary text-white grid place-items-center group-hover:-rotate-6 transition-transform"><Compass className="w-4.5 h-4.5" /></span>
          <span className="font-headline text-xl tracking-[-0.03em] text-on-surface">PathPilot</span>
        </button>

        <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/45" aria-label="Primary navigation">
          {NAV.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)} className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === id ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fff4eb] text-[#a44b29] text-xs font-bold"><Flame className="w-4 h-4" />{streak} days</span>
          <button onClick={onOpenNotifications} aria-label="Learning reminders" className="nav-icon"><Bell className="w-4 h-4" /></button>
          <span className="w-9 h-9 rounded-xl bg-[#d9e8df] text-primary grid place-items-center text-xs font-bold" title={user?.name}>{initials}</span>
          <button onClick={onLogout} aria-label="Sign out" className="nav-icon hover:text-error"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>

      <nav className="md:hidden px-3 pb-2 grid grid-cols-3 gap-1" aria-label="Mobile navigation">
        {NAV.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)} className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold ${activeTab === id ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'}`}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </nav>
    </header>
  );
}
