import { Preferences } from '@capacitor/preferences';

const ACCESS_TOKEN_KEY = 'exec_access_token';
const REFRESH_TOKEN_KEY = 'exec_refresh_token';
const API_BASE_KEY = 'exec_api_base_url';

function getDefaultApiBase(): string {
  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    return '';
  }
  return 'http://10.0.2.2:3000';
}

export async function getApiBaseUrl(): Promise<string> {
  const { value } = await Preferences.get({ key: API_BASE_KEY });
  return value || getDefaultApiBase();
}

export async function setTokens(accessToken: string, refreshToken: string): Promise<void> {
  await Promise.all([
    Preferences.set({ key: ACCESS_TOKEN_KEY, value: accessToken }),
    Preferences.set({ key: REFRESH_TOKEN_KEY, value: refreshToken }),
  ]);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    Preferences.remove({ key: ACCESS_TOKEN_KEY }),
    Preferences.remove({ key: REFRESH_TOKEN_KEY }),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  const { value } = await Preferences.get({ key: ACCESS_TOKEN_KEY });
  return value;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const baseUrl = await getApiBaseUrl();
  const token = await getAccessToken();

  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res = await fetch(`${baseUrl}${path}`, { ...init, headers });

  if (res.status === 401) {
    const { value: refreshToken } = await Preferences.get({ key: REFRESH_TOKEN_KEY });
    if (refreshToken) {
      const refreshRes = await fetch(`${baseUrl}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (refreshRes.ok) {
        const data = (await refreshRes.json()) as { accessToken: string; refreshToken: string };
        await setTokens(data.accessToken, data.refreshToken);
        headers.set('Authorization', `Bearer ${data.accessToken}`);
        res = await fetch(`${baseUrl}${path}`, { ...init, headers });
      } else {
        await clearTokens();
      }
    }
  }

  return res;
}
