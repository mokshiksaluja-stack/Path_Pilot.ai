import React, { useMemo } from 'react';
import { Bell, BookOpen, CheckCircle2, Circle, Clock3, Flame, LockKeyhole, Play, SunMedium } from 'lucide-react';
import confetti from 'canvas-confetti';

const videoFallback = (title) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} tutorial`)}`;
const calendarKey = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

export default function DailyTasksView({ roadmap, streak, onTaskToggle, onOpenNotifications }) {
  const allTasks = useMemo(() => (roadmap?.milestones || []).flatMap((milestone, milestoneIndex) =>
    (milestone.dailyTasks || []).map((task, taskIndex) => ({ ...task, milestoneIndex, taskIndex, milestoneTitle: milestone.title }))
  ), [roadmap]);
  const endOfToday = new Date(); endOfToday.setHours(23, 59, 59, 999);
  const todayKey = calendarKey(new Date());
  const pending = allTasks.filter((task) => !task.isCompleted).sort((a, b) => {
    const dateDifference = new Date(a.scheduledDate || 0) - new Date(b.scheduledDate || 0);
    return dateDifference || a.dayNumber - b.dayNumber;
  });
  const duePending = pending.filter((task) => !task.scheduledDate || new Date(task.scheduledDate) <= endOfToday);
  const latestCompletedToday = allTasks
    .filter((task) => task.isCompleted && calendarKey(task.completedAt) === todayKey)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))[0];
  const focusTask = duePending[0] || latestCompletedToday || pending[0] || allTasks[allTasks.length - 1];
  const activeDay = focusTask?.dayNumber || 1;
  const focusScheduleKey = calendarKey(focusTask?.scheduledDate);
  const todayTasks = focusScheduleKey
    ? allTasks.filter((task) => calendarKey(task.scheduledDate) === focusScheduleKey)
    : allTasks.filter((task) => task.dayNumber === activeDay);
  const doneToday = todayTasks.filter((task) => task.isCompleted).length;
  const totalMinutes = todayTasks.reduce((sum, task) => sum + (task.estimatedMins || 0), 0);
  const scheduledDate = focusTask?.scheduledDate ? new Date(focusTask.scheduledDate) : null;
  const available = Boolean(latestCompletedToday) || !scheduledDate || scheduledDate <= endOfToday;
  const openingLabel = scheduledDate?.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  if (!roadmap) return null;

  const complete = (task) => {
    if (task.isCompleted || !available) return;
    confetti({ particleCount: 45, spread: 55, origin: { y: 0.72 }, colors: ['#193b34', '#d6724a', '#e7cfae'] });
    onTaskToggle(task.milestoneIndex, task.taskIndex, task.id);
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-28 md:pt-32 pb-20">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div><p className="eyebrow flex items-center gap-2"><SunMedium className="w-4 h-4" />Today’s focus</p><h1 className="font-headline text-4xl sm:text-5xl tracking-[-0.04em] mt-3">{available ? `Day ${activeDay}, made manageable.` : 'You’re caught up for today.'}</h1><p className="text-on-surface-variant mt-3">{available ? 'Finish what is here. Tomorrow can wait.' : `Day ${activeDay} is ready for ${openingLabel}. Enjoy the breathing room.`}</p></div>
        <div className="flex items-center gap-2"><span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#fff3e8] text-[#a44b29] text-xs font-bold"><Flame className="w-4 h-4" />{streak} day streak</span><button onClick={onOpenNotifications} className="nav-icon" aria-label="Send a study reminder"><Bell className="w-4 h-4" /></button></div>
      </header>

      <section className="mt-8 bg-white rounded-[1.75rem] border border-outline-variant/50 shadow-[0_20px_60px_rgba(38,59,52,0.08)] overflow-hidden">
        <div className="p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant/45">
          <div><p className="text-xs text-on-surface-variant">{todayTasks[0]?.milestoneTitle}</p><p className="font-bold mt-1">{!available ? 'Your next focus is already prepared.' : doneToday === todayTasks.length ? 'Today is complete—well done.' : `${todayTasks.length - doneToday} small step${todayTasks.length - doneToday === 1 ? '' : 's'} left`}</p></div>
          <div className="flex items-center gap-4 text-xs text-on-surface-variant"><span className="flex items-center gap-1.5"><Clock3 className="w-4 h-4" />{totalMinutes} min total</span><span>{doneToday}/{todayTasks.length} done</span></div>
        </div>

        {!available ? (
          <div className="p-10 text-center"><LockKeyhole className="w-8 h-8 text-outline mx-auto" /><h2 className="font-headline text-2xl mt-4">Your next learning day is resting.</h2><p className="text-sm text-on-surface-variant mt-2">It opens on {openingLabel}.</p></div>
        ) : (
          <div className="p-4 sm:p-6 space-y-3">
            {todayTasks.map((task) => {
              const documentationUrl = task.documentationUrl || task.resourceUrl;
              return (
                <article key={task.id || task.taskIndex} className={`p-4 sm:p-5 rounded-2xl border transition-all ${task.isCompleted ? 'bg-surface-container-low/70 border-outline-variant/35' : 'bg-[#f7faf7] border-[#d8e5dc]'}`}>
                  <div className="flex gap-3.5">
                    <button onClick={() => complete(task)} disabled={task.isCompleted} aria-label={task.isCompleted ? `${task.title} complete` : `Complete ${task.title}`} className="text-primary mt-0.5 shrink-0 disabled:text-secondary">{task.isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}</button>
                    <div className="flex-1 min-w-0"><div className="flex flex-wrap gap-2 items-center text-[11px] text-on-surface-variant"><span className="font-bold text-primary">{task.difficulty || 'MEDIUM'}</span><span>·</span><span>{task.estimatedMins} minutes</span></div><h2 className={`font-bold text-base mt-1 ${task.isCompleted ? 'line-through text-on-surface-variant' : ''}`}>{task.title}</h2><p className="text-sm leading-6 text-on-surface-variant mt-1.5">{task.description}</p>
                      <div className="flex flex-wrap gap-2 mt-4">{documentationUrl && <a className="resource-button" href={documentationUrl} target="_blank" rel="noreferrer"><BookOpen className="w-3.5 h-3.5" />Read guide</a>}<a className="resource-button resource-video" href={task.videoUrl || videoFallback(task.title)} target="_blank" rel="noreferrer"><Play className="w-3.5 h-3.5" />Watch lesson</a></div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-5 p-5 rounded-2xl border border-dashed border-outline-variant bg-white/35 flex items-center gap-3 text-on-surface-variant"><span className="w-9 h-9 rounded-xl bg-surface-container grid place-items-center"><LockKeyhole className="w-4 h-4" /></span><div><p className="text-sm font-bold text-on-surface">Day {available ? activeDay + 1 : activeDay} is locked</p><p className="text-xs mt-0.5">{available ? 'It will open when today is complete and its scheduled day arrives.' : `It opens on ${openingLabel}; there is nothing else you need to do today.`}</p></div></div>
    </div>
  );
}
