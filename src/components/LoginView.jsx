import React, { useState } from 'react';
import { ArrowLeft, Compass, LogIn, ShieldCheck, UserPlus } from 'lucide-react';

export default function LoginView({ onLogin, onRegister, onBack, initialMode = 'login', pendingGoal }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'register') {
        await onRegister(name, email, password);
      } else {
        await onLogin(email, password);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || `${mode === 'register' ? 'Account creation' : 'Sign in'} failed. Check your details and try again.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background bg-grid-pattern flex items-center justify-center p-4 font-body text-on-surface">
      <section className="w-full max-w-md rounded-3xl bg-surface-container-lowest border border-outline-variant/60 shadow-tactile-3d p-7 sm:p-9">
        <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-xs font-bold text-on-surface-variant hover:text-primary">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </button>
        <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-primary-glow">
          <Compass className="w-6 h-6" />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-wider text-primary">PathPilot AI</p>
        <h1 className="mt-1 font-headline font-bold text-3xl">{mode === 'register' ? 'Create your learning space' : 'Continue your learning path'}</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          {pendingGoal
            ? `Save your “${pendingGoal}” roadmap and return to it from any device.`
            : mode === 'register'
              ? 'Start with a zero-day streak and build it one focused day at a time.'
              : 'Sign in to load your saved roadmaps, streak, and adaptive schedule.'}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <button type="button" onClick={() => { setMode('login'); setError(''); }} className={`py-2 rounded-lg text-xs font-bold ${mode === 'login' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'}`}>Sign in</button>
          <button type="button" onClick={() => { setMode('register'); setError(''); }} className={`py-2 rounded-lg text-xs font-bold ${mode === 'register' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'}`}>Create account</button>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="register-name" className="block text-xs font-bold mb-1.5">Name</label>
              <input id="register-name" type="text" autoComplete="name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} className="w-full px-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant/60 focus:outline-none focus:border-primary" />
            </div>
          )}
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold mb-1.5">Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant/60 focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-bold mb-1.5">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              minLength={10}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant/60 focus:outline-none focus:border-primary"
            />
          </div>

          {error && <p role="alert" className="text-xs text-error bg-error-container rounded-xl p-3">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary text-white font-headline font-bold shadow-primary-glow flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {mode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {loading ? (mode === 'register' ? 'Creating account…' : 'Signing in…') : (mode === 'register' ? 'Create account & continue' : 'Sign in')}
          </button>
        </form>

        <div className="mt-6 flex items-start gap-2 text-[11px] text-on-surface-variant">
          <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
          <span>Passwords are verified by the core account service and never stored in the browser.</span>
        </div>
      </section>
    </main>
  );
}
