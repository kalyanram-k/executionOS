import React, { useState } from 'react';
import { Lock, Mail, User, ArrowRight, AlertCircle } from 'lucide-react';
import { apiFetch, setTokens } from '../services/apiClient';
import {
  Button,
  Card,
  SegmentedTabs,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';

type AuthMode = 'login' | 'register';

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email: trimmedEmail, password }
          : { email: trimmedEmail, password, name: name.trim() || undefined };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error || `Authentication failed (${res.status}).`);
        return;
      }

      if (!payload?.accessToken || !payload?.refreshToken) {
        setError('Invalid authentication response from server.');
        return;
      }

      await setTokens(payload.accessToken, payload.refreshToken);
      onAuthSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ex-bg)] text-[var(--ex-ink)] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-[var(--ex-sage)] border border-[var(--ex-border)] text-[11px] font-semibold tracking-wider uppercase text-[var(--ex-primary)]">
            EXECUTION.OS
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ex-ink)]">
            {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
          </h1>
          <p className="text-sm text-[var(--ex-ink-muted)]">
            {mode === 'login'
              ? 'Sign in to sync your tasks, goals, and execution logs.'
              : 'Set up an account to persist your data across devices.'}
          </p>
        </div>

        <Card padding="lg" className="space-y-5">
          <SegmentedTabs<AuthMode>
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
            options={[
              { value: 'login', label: 'Sign In' },
              { value: 'register', label: 'Register' },
            ]}
          />

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className={labelClass} htmlFor="auth-name">
                  Name (optional)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--ex-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className={`${inputClass} pl-10`}
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div>
              <label className={labelClass} htmlFor="auth-email">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--ex-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${inputClass} pl-10`}
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="auth-password">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--ex-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
                  className={`${inputClass} pl-10`}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full justify-center py-2.5">
              <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
