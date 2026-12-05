import { apiFetch, clearTokens, setTokens } from './apiClient';
import { syncEngine } from './syncEngine';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  preferences?: Record<string, unknown>;
}

export async function registerUser(
  email: string,
  password: string,
  name: string
): Promise<AuthUser> {
  const res = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Registration failed');
  }
  await setTokens(data.accessToken, data.refreshToken);
  void syncEngine.syncNow();
  return data.user as AuthUser;
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Login failed');
  }
  await setTokens(data.accessToken, data.refreshToken);
  void syncEngine.syncNow();
  return data.user as AuthUser;
}

export async function logoutUser(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) });
  } finally {
    await clearTokens();
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const res = await apiFetch('/api/auth/me');
  if (!res.ok) return null;
  const data = await res.json();
  return (data.user as AuthUser) || null;
}
