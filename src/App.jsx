import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LandingHero from './components/LandingHero';
import RoadmapCanvas from './components/RoadmapCanvas';
import DailyTasksView from './components/DailyTasksView';
import MultiAgentProgress from './components/MultiAgentProgress';
import AdaptiveRebalanceModal from './components/AdaptiveRebalanceModal';
import NotificationModal from './components/NotificationModal';
import Footer from './components/Footer';
import LoginView from './components/LoginView';
import PublicNavbar from './components/PublicNavbar';
import { aiService, coreService, authService, systemService } from './services/api';

// Initial pre-loaded curriculum for immediate exploration
const INITIAL_ROADMAP = {
  goalId: 'sample-goal-react-30',
  goalTitle: 'Master Full-Stack React & Node in 30 Days',
  summary: 'Deconstructed 30-day curriculum with 15–30 minute daily micro-tasks covering component architecture, RESTful API design, PostgreSQL persistence, and deployment.',
  totalDays: 30,
  dailyHours: 2.0,
  isCached: true,
  milestones: [
    {
      id: 'm1',
      title: 'Week 1: Modern React 18, Hooks & State Architecture',
      dailyTasks: [
        {
          id: 't1',
          dayNumber: 1,
          title: 'React 18 Fiber & Virtual DOM Fundamentals',
          description: 'Understand the reconciliation engine, component mounting lifecycle, and create your first functional component tree.',
          estimatedMins: 25,
          difficulty: 'EASY',
          isCompleted: true,
          resourceUrl: 'https://react.dev/learn/describing-the-ui',
        },
        {
          id: 't2',
          dayNumber: 2,
          title: 'useState & Controlled Form Inputs',
          description: 'Build interactive forms, manage state immutability, and handle multi-field changes with atomic handlers.',
          estimatedMins: 30,
          difficulty: 'EASY',
          isCompleted: true,
          resourceUrl: 'https://react.dev/learn/state-a-components-memory',
        },
        {
          id: 't3',
          dayNumber: 3,
          title: 'useEffect, Cleanup Functions & AbortController',
          description: 'Fetch data from REST APIs, handle async side effects cleanly, and cancel inflight requests on component unmount.',
          estimatedMins: 30,
          difficulty: 'MEDIUM',
          isCompleted: true,
          resourceUrl: 'https://react.dev/learn/synchronizing-with-effects',
        },
        {
          id: 't4',
          dayNumber: 4,
          title: 'Custom Hooks & Context API Architecture',
          description: 'Extract reusable logic into useLocalStorage and useDebounce hooks; avoid prop-drilling with Context.',
          estimatedMins: 30,
          difficulty: 'MEDIUM',
          isCompleted: false,
          resourceUrl: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
        },
        {
          id: 't5',
          dayNumber: 5,
          title: 'Performance: useMemo, useCallback & Profiler',
          description: 'Audit render bottlenecks using React DevTools Profiler and memoize expensive computed filters.',
          estimatedMins: 30,
          difficulty: 'HARD',
          isCompleted: false,
          resourceUrl: 'https://react.dev/reference/react/useMemo',
        },
      ],
    },
    {
      id: 'm2',
      title: 'Week 2: Backend Architecture with Node.js & Express',
      dailyTasks: [
        {
          id: 't6',
          dayNumber: 6,
          title: 'Express Server & Modular Clean Architecture',
          description: 'Set up Express with Helmet, CORS, and organize controllers, routes, and error middleware into layers.',
          estimatedMins: 25,
          difficulty: 'EASY',
          isCompleted: false,
          resourceUrl: 'https://expressjs.com/en/guide/routing.html',
        },
        {
          id: 't7',
          dayNumber: 7,
          title: 'PostgreSQL Relational Schema & Prisma ORM',
          description: 'Define User and Task entities in schema.prisma, run database migrations, and write clean type-safe queries.',
          estimatedMins: 30,
          difficulty: 'MEDIUM',
          isCompleted: false,
          resourceUrl: 'https://www.prisma.io/docs/getting-started',
        },
        {
          id: 't8',
          dayNumber: 8,
          title: 'JWT Authentication & Password Hashing',
          description: 'Implement secure registration, bcrypt password hashing, and verify Bearer JWT tokens in middleware.',
          estimatedMins: 30,
          difficulty: 'MEDIUM',
          isCompleted: false,
          resourceUrl: 'https://jwt.io/introduction',
        },
      ],
    },
    {
      id: 'm3',
      title: 'Week 3: Microservices, Redis Caching & BullMQ',
      dailyTasks: [
        {
          id: 't9',
          dayNumber: 9,
          title: 'Redis 7 Query Caching Layer',
          description: 'Integrate ioredis connection pool with exponential backoff and cache duplicate queries with TTL.',
          estimatedMins: 25,
          difficulty: 'MEDIUM',
          isCompleted: false,
          resourceUrl: 'https://redis.io/docs/latest/develop/connect/clients/nodejs/',
        },
        {
          id: 't10',
          dayNumber: 10,
          title: 'Asynchronous Background Jobs with BullMQ',
          description: 'Dispatch scheduled study nudges into BullMQ queue and consume jobs asynchronously with worker concurrency.',
          estimatedMins: 30,
          difficulty: 'HARD',
          isCompleted: false,
          resourceUrl: 'https://docs.bullmq.io/',
        },
      ],
    },
    {
      id: 'm4',
      title: 'Week 4: Full-Stack Integration & Production Deployment',
      dailyTasks: [
        {
          id: 't11',
          dayNumber: 11,
          title: 'End-to-End API Gateway Reverse Proxy',
          description: 'Connect React frontend with API Gateway (:5050), testing auth headers and rate limiting.',
          estimatedMins: 30,
          difficulty: 'MEDIUM',
          isCompleted: false,
          resourceUrl: 'https://vitejs.dev/config/server-options.html#server-proxy',
        },
        {
          id: 't12',
          dayNumber: 12,
          title: 'Containerization with Docker Compose',
          description: 'Author multi-stage Dockerfiles for client, gateway, and services; spin up unified cluster.',
          estimatedMins: 30,
          difficulty: 'HARD',
          isCompleted: false,
          resourceUrl: 'https://docs.docker.com/compose/',
        },
      ],
    },
  ],
};

function mapPersistedGoal(goal, isCached = false, agentTrace = null) {
  return {
    goalId: goal.id,
    goalTitle: goal.title,
    summary: goal.roadmap?.summary || `Personalized learning path for ${goal.title}`,
    totalDays: goal.roadmap?.totalDays || 30,
    dailyHours: goal.dailyHours,
    createdAt: goal.createdAt,
    isCached,
    persisted: true,
    agentTrace: agentTrace || goal.roadmap?.agentTrace || [],
    milestones: (goal.roadmap?.milestones || []).map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      notes: milestone.notes,
      notesGeneratedAt: milestone.notesGeneratedAt,
      dailyTasks: (milestone.dailyTasks || []).map((task) => ({ ...task })),
    })),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('landing');
  const [roadmap, setRoadmap] = useState(null);
  const [roadmaps, setRoadmaps] = useState([]);
  const [streak, setStreak] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRebalanceOpen, setIsRebalanceOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [systemHealth, setSystemHealth] = useState(null);
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [notesLoadingId, setNotesLoadingId] = useState(null);
  const [authScreen, setAuthScreen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [pendingRoadmapParams, setPendingRoadmapParams] = useState(null);

  const loadWorkspace = async (sessionUser) => {
    setUser(sessionUser);
    setStreak(sessionUser.currentStreak || 0);
    const health = await systemService.health().catch(() => ({ status: 'DEGRADED', dependencies: {} }));
    setSystemHealth(health);
    const goals = await coreService.getUserGoals(sessionUser.id);
    const savedRoadmaps = (goals.data || []).map((goal) => mapPersistedGoal(goal));
    setRoadmaps(savedRoadmaps);
    setRoadmap(savedRoadmaps[0] || null);
    return savedRoadmaps;
  };

  // Restore a previously authenticated session without embedding demo credentials.
  useEffect(() => {
    let active = true;
    async function initializeSession() {
      const storedUser = authService.getCurrentUser();
      if (!storedUser) {
        if (active) setAuthChecking(false);
        return;
      }
      try {
        await authService.me();
        if (active) await loadWorkspace(storedUser);
      } catch (err) {
        authService.logout();
        if (active) setUser(null);
      } finally {
        if (active) setAuthChecking(false);
      }
    }
    initializeSession();
    return () => { active = false; };
  }, []);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleLogin = async (email, password) => {
    const session = await authService.login(email, password);
    await completeAuthentication(session);
  };

  const handleRegister = async (name, email, password) => {
    const session = await authService.register(name, email, password);
    await completeAuthentication(session);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setRoadmap(null);
    setRoadmaps([]);
    setStreak(0);
    setAuthScreen(false);
    setActiveTab('landing');
  };

  // Generate Roadmap via AI Orchestrator through API Gateway
  const handleGenerate = async (params) => {
    setIsGenerating(true);
    try {
      const res = await aiService.generateRoadmap(params);
      if (res?.goal) {
        const generatedRoadmap = mapPersistedGoal(res.goal, Boolean(res.cached), res.agentTrace);
        generatedRoadmap.cache = res.cache;
        setRoadmap(generatedRoadmap);
        setRoadmaps((current) => [generatedRoadmap, ...current.filter((item) => item.goalId !== generatedRoadmap.goalId)]);
        setActiveTab('tasks');
        showToast(
          res.cached
            ? `Your approved path was served from Redis${res.cache?.lookupMs != null ? ` in ${res.cache.lookupMs}ms` : ''}.`
            : 'Your path passed all four specialist checks.',
          'success'
        );
      }
    } catch (err) {
      console.error('Roadmap generation failed:', err);
      showToast(err.response?.data?.details || err.response?.data?.message || 'Roadmap generation failed. Please retry in a moment.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const completeAuthentication = async (session) => {
    const existingRoadmaps = await loadWorkspace(session.user);
    setAuthScreen(false);
    const queuedRoadmap = pendingRoadmapParams;
    setPendingRoadmapParams(null);
    if (queuedRoadmap) {
      await handleGenerate(queuedRoadmap);
    } else if (existingRoadmaps.length) {
      setActiveTab('tasks');
    } else {
      setActiveTab('landing');
    }
  };

  const requestFirstRoadmap = (params) => {
    setPendingRoadmapParams(params);
    setAuthMode('register');
    setAuthScreen(true);
  };

  const handleSelectRoadmap = (goalId) => {
    const selected = roadmaps.find((item) => item.goalId === goalId);
    if (selected) setRoadmap(selected);
  };

  // Toggle Task Completion
  const handleTaskToggle = async (milestoneIndex, taskIndex, taskId) => {
    const currentTask = roadmap.milestones[milestoneIndex]?.dailyTasks[taskIndex];
    if (!currentTask || currentTask.isCompleted) return;
    let savedTask = null;
    if (roadmap.persisted) {
      try {
        const result = await coreService.completeTask(taskId, currentTask.difficulty || 'MEDIUM');
        savedTask = result.data.task;
        setStreak(result.data.user.currentStreak);
        setUser((currentUser) => ({ ...currentUser, currentStreak: result.data.user.currentStreak }));
        authService.updateCurrentUser({ currentStreak: result.data.user.currentStreak });
      } catch (err) {
        showToast(err.response?.data?.error || 'Could not save task completion.', 'error');
        return;
      }
    }
    setRoadmap((prev) => {
      const updated = JSON.parse(JSON.stringify(prev));
      const targetTask = updated.milestones[milestoneIndex]?.dailyTasks[taskIndex];
      if (!targetTask) return prev;

      targetTask.isCompleted = true;
      targetTask.completedAt = savedTask?.completedAt || new Date().toISOString();

      // Update streak
      if (!prev.persisted) setStreak((s) => s + 1);

      setRoadmaps((items) => items.map((item) => item.goalId === updated.goalId ? updated : item));
      return updated;
    });
    showToast('🎉 Task completed and progress saved.', 'success');
  };

  // Apply Schedule Rebalance
  const handleApplyRebalance = (result) => {
    if (!result?.recoveryPlan) return;
    const plan = result.recoveryPlan;

    if (result.goal) {
      const adaptedRoadmap = mapPersistedGoal(result.goal);
      setRoadmap(adaptedRoadmap);
      setRoadmaps((items) => items.map((item) => item.goalId === adaptedRoadmap.goalId ? adaptedRoadmap : item));
    } else {
      setRoadmap((prev) => ({ ...prev, totalDays: plan.adjustedTotalDays || prev.totalDays }));
    }

    showToast('✨ Schedule updated: remaining tasks smoothly redistributed!', 'success');
    setActiveTab('canvas');
  };

  const handleGenerateNotes = async (milestoneId) => {
    setNotesLoadingId(milestoneId);
    try {
      const result = await aiService.generateMilestoneNotes(milestoneId);
      setRoadmap((current) => {
        const updated = {
          ...current,
          milestones: current.milestones.map((milestone) => (
            milestone.id === milestoneId ? { ...milestone, notes: result.notes } : milestone
          )),
        };
        setRoadmaps((items) => items.map((item) => item.goalId === updated.goalId ? updated : item));
        return updated;
      });
      showToast('Your milestone revision notes are ready.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || err.response?.data?.details || 'Could not create notes yet.', 'error');
    } finally {
      setNotesLoadingId(null);
    }
  };

  const currentTask = roadmap?.milestones
    ?.flatMap((milestone) => milestone.dailyTasks || [])
    .filter((task) => !task.isCompleted)
    .sort((a, b) => a.dayNumber - b.dayNumber)[0];

  if (authChecking) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-sm text-on-surface-variant">Loading PathPilot…</div>;
  }

  if (!user && authScreen) {
    return (
      <LoginView
        onLogin={handleLogin}
        onRegister={handleRegister}
        onBack={() => { setAuthScreen(false); setPendingRoadmapParams(null); }}
        initialMode={authMode}
        pendingGoal={pendingRoadmapParams?.goalTitle}
      />
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background font-body text-on-surface flex flex-col">
        <PublicNavbar onSignIn={() => { setAuthMode('login'); setAuthScreen(true); }} />
        <LandingHero onGenerate={requestFirstRoadmap} isGenerating={false} />
        <Footer systemHealth={systemHealth} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-body text-on-surface flex flex-col">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="px-4 py-3 rounded-xl bg-on-surface text-surface text-xs font-semibold shadow-2xl flex items-center gap-2">
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Persistent Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        streak={streak}
        onOpenNotifications={() => setIsNotifOpen(true)}
        onOpenRebalance={() => setIsRebalanceOpen(true)}
        onLogout={handleLogout}
        user={user}
      />

      {/* Main View Switcher */}
      <main className="flex-1">
        {activeTab === 'landing' && (
          <LandingHero onGenerate={handleGenerate} isGenerating={isGenerating} />
        )}

        {activeTab === 'canvas' && roadmap && (
          <RoadmapCanvas
            roadmap={roadmap}
            roadmaps={roadmaps}
            onSelectRoadmap={handleSelectRoadmap}
            onTaskToggle={handleTaskToggle}
            onOpenRebalance={() => setIsRebalanceOpen(true)}
            onOpenNotifications={() => setIsNotifOpen(true)}
            onGenerateNotes={handleGenerateNotes}
            notesLoadingId={notesLoadingId}
          />
        )}

        {activeTab === 'tasks' && roadmap && (
          <DailyTasksView
            roadmap={roadmap}
            streak={streak}
            onTaskToggle={handleTaskToggle}
            onOpenNotifications={() => setIsNotifOpen(true)}
          />
        )}

        {activeTab !== 'landing' && !roadmap && (
          <LandingHero onGenerate={handleGenerate} isGenerating={isGenerating} />
        )}
      </main>

      {/* Multi-Agent LangGraph Progress Overlay */}
      <MultiAgentProgress
        isGenerating={isGenerating}
      />

      {/* Adaptive Rebalancing Modal ("Fell Behind") */}
      <AdaptiveRebalanceModal
        isOpen={isRebalanceOpen}
        onClose={() => setIsRebalanceOpen(false)}
        roadmap={roadmap}
        onApplyRebalance={handleApplyRebalance}
      />

      {/* Background Notification Nudge Modal (Email / WhatsApp) */}
      <NotificationModal
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        currentTask={currentTask}
      />

      {/* Footer */}
      <Footer systemHealth={systemHealth} />

    </div>
  );
}
