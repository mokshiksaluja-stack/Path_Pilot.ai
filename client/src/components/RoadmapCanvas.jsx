import React, { useMemo, useState } from 'react';
import {
  ArrowRight, BookOpen, Bot, CalendarDays, Check, CheckCircle2, ChevronDown,
  Circle, Clock3, FileText, Layers3, LockKeyhole, Play, RefreshCw, Sparkles,
} from 'lucide-react';

function videoFallback(title) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} tutorial`)}`;
}

function NotesCard({ notes }) {
  if (!notes) return null;
  return (
    <div className="mt-4 rounded-2xl bg-[#f7f2e8] border border-[#eadfc9] p-5 sm:p-6">
      <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#8a633d]">Your revision sheet</p>
      <h4 className="font-headline text-xl mt-2">{notes.title}</h4>
      <p className="mt-2 text-sm leading-6 text-on-surface-variant">{notes.overview}</p>
      <div className="grid sm:grid-cols-2 gap-3 mt-5">
        {(notes.key_concepts || notes.keyConcepts || []).map((concept) => (
          <div key={concept.title} className="bg-white/70 rounded-xl p-4">
            <p className="font-bold text-sm">{concept.title}</p>
            <p className="text-xs leading-5 text-on-surface-variant mt-1">{concept.explanation}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid sm:grid-cols-2 gap-5 text-sm">
        <div><p className="font-bold mb-2">Can you do these?</p><ul className="space-y-2 text-on-surface-variant">{(notes.practical_checklist || notes.practicalChecklist || []).map((item) => <li key={item} className="flex gap-2"><Check className="w-4 h-4 text-secondary shrink-0 mt-0.5" />{item}</li>)}</ul></div>
        <div><p className="font-bold mb-2">Quick self-check</p><ol className="space-y-2 text-on-surface-variant list-decimal pl-4">{(notes.review_questions || notes.reviewQuestions || []).map((item) => <li key={item}>{item}</li>)}</ol></div>
      </div>
      <p className="mt-5 pt-4 border-t border-[#e2d5bd] text-sm text-on-surface-variant"><strong className="text-on-surface">Next:</strong> {notes.next_step || notes.nextStep}</p>
    </div>
  );
}

export default function RoadmapCanvas({ roadmap, roadmaps = [], onSelectRoadmap, onTaskToggle, onOpenRebalance, onGenerateNotes, notesLoadingId }) {
  const [showTrace, setShowTrace] = useState(false);
  const [openNotes, setOpenNotes] = useState({});

  const allTasks = useMemo(() => (roadmap?.milestones || []).flatMap((milestone, milestoneIndex) =>
    (milestone.dailyTasks || []).map((task, taskIndex) => ({ ...task, milestoneIndex, taskIndex }))
  ), [roadmap]);
  const pending = allTasks.filter((task) => !task.isCompleted).sort((a, b) => a.dayNumber - b.dayNumber);
  const activeDay = pending[0]?.dayNumber || Math.max(...allTasks.map((task) => task.dayNumber || 1), 1);
  const scheduledDate = pending[0]?.scheduledDate ? new Date(pending[0].scheduledDate) : null;
  const endOfToday = new Date(); endOfToday.setHours(23, 59, 59, 999);
  const activeDayAvailable = !scheduledDate || scheduledDate <= endOfToday;
  const openingLabel = scheduledDate?.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const total = allTasks.length;
  const completed = allTasks.filter((task) => task.isCompleted).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  if (!roadmap) return null;

  return (
    <div className="w-full max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-10 pt-28 md:pt-32 pb-20">
      {roadmaps.length > 0 && (
        <div className="mb-6 rounded-2xl border border-outline-variant/50 bg-white/65 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-primary shrink-0">
            <Layers3 className="w-4 h-4" /> Your saved roadmaps
          </span>
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            {roadmaps.map((savedRoadmap) => (
              <button
                type="button"
                key={savedRoadmap.goalId}
                onClick={() => onSelectRoadmap?.(savedRoadmap.goalId)}
                className={`shrink-0 max-w-72 px-3.5 py-2 rounded-xl text-left border transition-colors ${savedRoadmap.goalId === roadmap.goalId ? 'bg-primary text-white border-primary' : 'bg-white text-on-surface-variant border-outline-variant/55 hover:text-primary'}`}
                title={savedRoadmap.goalTitle}
              >
                <span className="block truncate text-xs font-bold">{savedRoadmap.goalTitle}</span>
                {savedRoadmap.createdAt && <span className={`block text-[10px] mt-0.5 ${savedRoadmap.goalId === roadmap.goalId ? 'text-white/65' : 'text-outline'}`}>{new Date(savedRoadmap.createdAt).toLocaleDateString()}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      <header className="grid lg:grid-cols-[1fr_auto] gap-8 items-end pb-9 border-b border-outline-variant/55">
        <div>
          <p className="eyebrow">Your learning path</p>
          <h1 className="font-headline text-3xl sm:text-5xl tracking-[-0.04em] mt-3 max-w-3xl">{roadmap.goalTitle}</h1>
          <p className="mt-4 text-sm sm:text-base leading-7 text-on-surface-variant max-w-3xl">{roadmap.summary}</p>
        </div>
        <div className="min-w-56">
          <div className="flex justify-between items-baseline"><strong className="font-headline text-3xl text-primary">{percent}%</strong><span className="text-xs text-on-surface-variant">{completed} of {total} complete</span></div>
          <div className="h-2 rounded-full bg-surface-container mt-3 overflow-hidden"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} /></div>
          <button onClick={onOpenRebalance} className="mt-4 text-xs font-bold text-primary inline-flex items-center gap-2"><RefreshCw className="w-3.5 h-3.5" /> Adjust my pace</button>
        </div>
      </header>

      <section className="mt-7 rounded-2xl border border-outline-variant/55 bg-white overflow-hidden">
        <button onClick={() => setShowTrace((value) => !value)} className="w-full p-4 sm:px-5 flex items-center justify-between gap-4 text-left">
          <span className="flex items-center gap-3"><span className="w-9 h-9 rounded-xl bg-[#e7f0ea] grid place-items-center text-primary"><Bot className="w-4 h-4" /></span><span><strong className="block text-sm">How this path was checked</strong><span className="text-xs text-on-surface-variant">{roadmap.isCached ? 'Previously approved path · served from cache' : 'Specialist agent audit available'}</span></span></span>
          <ChevronDown className={`w-4 h-4 text-outline transition-transform ${showTrace ? 'rotate-180' : ''}`} />
        </button>
        {showTrace && <div className="px-5 pb-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">{(roadmap.agentTrace || []).map((entry, index) => <div key={`${entry.agent}-${index}`} className="rounded-xl bg-surface-container-low p-3"><div className="flex items-center gap-2 text-xs font-bold text-primary"><CheckCircle2 className="w-3.5 h-3.5" />{entry.agent}</div><p className="text-[11px] leading-4 text-on-surface-variant mt-1.5">{entry.detail}</p></div>)}</div>}
      </section>

      <div className="mt-10 space-y-4">
        {(roadmap.milestones || []).map((milestone, milestoneIndex) => {
          const tasks = milestone.dailyTasks || [];
          const done = tasks.filter((task) => task.isCompleted).length;
          const complete = tasks.length > 0 && done === tasks.length;
          const nextUp = tasks.some((task) => task.dayNumber === activeDay);
          const active = nextUp && activeDayAvailable;
          const waiting = nextUp && !activeDayAvailable;
          const locked = !complete && !active;
          const todayTasks = tasks.map((task, taskIndex) => ({ ...task, taskIndex })).filter((task) => task.dayNumber === activeDay);
          const notesOpen = openNotes[milestone.id];

          return (
            <section key={milestone.id || milestoneIndex} className={`rounded-[1.6rem] border overflow-hidden ${active ? 'bg-white border-primary/35 shadow-[0_18px_50px_rgba(35,59,52,0.09)]' : 'bg-white/55 border-outline-variant/45'}`}>
              <div className="p-5 sm:p-7 flex items-start gap-4 sm:gap-5">
                <span className={`w-11 h-11 rounded-2xl grid place-items-center shrink-0 ${complete ? 'bg-[#dfeee4] text-primary' : active ? 'bg-primary text-white' : 'bg-surface-container text-outline'}`}>
                  {complete ? <Check className="w-5 h-5" /> : active ? <span className="font-headline text-sm">{milestoneIndex + 1}</span> : <LockKeyhole className="w-4 h-4" />}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap gap-2 items-center"><span className="eyebrow">Milestone {milestoneIndex + 1}</span>{active && <span className="status-pill">In progress</span>}{waiting && <span className="status-pill">Next up</span>}{complete && <span className="status-pill status-complete">Complete</span>}{locked && !waiting && <span className="text-xs text-outline">Locked</span>}</div>
                  <h2 className={`font-headline text-xl sm:text-2xl mt-2 ${locked ? 'text-on-surface-variant' : 'text-on-surface'}`}>{milestone.title}</h2>
                  <p className="text-xs text-on-surface-variant mt-2">{done} of {tasks.length} tasks complete</p>

                  {active && (
                    <div className="mt-6">
                      <div className="flex items-center gap-2 mb-3"><CalendarDays className="w-4 h-4 text-primary" /><p className="text-sm font-bold">Day {activeDay} · only today’s work is open</p></div>
                      <div className="space-y-3">
                        {todayTasks.map((task) => {
                          const documentationUrl = task.documentationUrl || task.resourceUrl;
                          const videoUrl = task.videoUrl || videoFallback(task.title);
                          return (
                            <article key={task.id || task.taskIndex} className={`rounded-2xl p-4 sm:p-5 border ${task.isCompleted ? 'bg-surface-container-low/70 border-outline-variant/35' : 'bg-[#f7faf7] border-[#dbe7de]'}`}>
                              <div className="flex gap-3.5">
                                <button onClick={() => onTaskToggle(milestoneIndex, task.taskIndex, task.id)} disabled={task.isCompleted} aria-label={task.isCompleted ? `${task.title} completed` : `Complete ${task.title}`} className="mt-0.5 shrink-0 text-primary disabled:text-secondary">{task.isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}</button>
                                <div className="flex-1"><div className="flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant"><span className="font-bold text-primary">{task.difficulty || 'MEDIUM'}</span><span>·</span><span className="flex items-center gap-1"><Clock3 className="w-3 h-3" />{task.estimatedMins} min</span></div><h3 className={`font-bold mt-1 ${task.isCompleted ? 'line-through text-on-surface-variant' : ''}`}>{task.title}</h3><p className="text-sm leading-6 text-on-surface-variant mt-1">{task.description}</p>
                                  <div className="flex flex-wrap gap-2 mt-4">{documentationUrl && <a href={documentationUrl} target="_blank" rel="noreferrer" className="resource-button"><BookOpen className="w-3.5 h-3.5" /> Read guide</a>}<a href={videoUrl} target="_blank" rel="noreferrer" className="resource-button resource-video"><Play className="w-3.5 h-3.5" /> Watch lesson</a></div>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {waiting && <div className="mt-5 flex items-center gap-2 text-sm text-outline"><LockKeyhole className="w-4 h-4" />Day {activeDay} opens on {openingLabel}. Your task stays hidden until then.</div>}
                  {locked && !waiting && <div className="mt-5 flex items-center gap-2 text-sm text-outline"><LockKeyhole className="w-4 h-4" />This opens when the previous milestone is complete.</div>}

                  {complete && (
                    <div className="mt-5">
                      <button onClick={() => milestone.notes ? setOpenNotes((prev) => ({ ...prev, [milestone.id]: !prev[milestone.id] })) : onGenerateNotes(milestone.id)} disabled={notesLoadingId === milestone.id} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f4eadb] text-[#76502e] text-xs font-bold hover:bg-[#eedfc9] disabled:opacity-60">
                        {notesLoadingId === milestone.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                        {notesLoadingId === milestone.id ? 'Writing your notes…' : milestone.notes ? (notesOpen ? 'Hide revision notes' : 'Open revision notes') : 'Create revision notes'}
                      </button>
                      {milestone.notes && notesOpen && <NotesCard notes={milestone.notes} />}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl bg-primary text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-3"><Sparkles className="w-5 h-5 shrink-0 mt-0.5 text-[#bfe6ce]" /><div><p className="font-bold">The rest of the path is intentionally quiet.</p><p className="text-sm text-white/70 mt-1">Future tasks unlock one learning day at a time, so planning never becomes pressure.</p></div></div>
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#cdebd8]">Day {activeDayAvailable ? activeDay + 1 : activeDay} <ArrowRight className="w-3.5 h-3.5" /> locked</span>
      </div>
    </div>
  );
}
