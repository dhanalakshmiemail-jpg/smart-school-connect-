// Accept the backend address with or without a trailing slash or a trailing "/api" (paths below add "/api").
const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
const TOKEN_KEY = 'ssc_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function attempt<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, signal, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError(0, 'Cannot reach the server. Please check your connection and try again.');
  }
  const text = await res.text().catch(() => '');
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  // The website answered with a web page instead of JSON: the API address is missing or wrong, so the
  // single-page app's catch-all rewrite replied. Say so clearly instead of failing later with a vague error.
  if (res.ok && data === null && /^\s*</.test(text)) {
    throw new ApiError(404, 'The website is not connected to the API. Set VITE_API_BASE_URL to your backend address in the frontend project, then redeploy it.');
  }
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    const serverMessage = (data as { message?: string } | null)?.message;
    const fallback =
      res.status === 404
        ? 'The API was not found. Check that VITE_API_BASE_URL is your backend address (for example https://your-backend.vercel.app).'
        : res.status >= 500
          ? 'The server had a problem. Open your backend address followed by /api/health to see what is missing.'
          : 'Something went wrong. Please try again.';
    throw new ApiError(res.status, serverMessage ?? fallback);
  }
  return data as T;
}

/**
 * A serverless backend can fail its very first request while it wakes up and connects to the
 * database. Reads and sign-in are safe to repeat, so retry those once before showing an error.
 */
async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const safeToRetry = method === 'GET' || path.startsWith('/auth/login') || path.startsWith('/auth/student-login');
  try {
    return await attempt<T>(method, path, body, signal);
  } catch (e) {
    const status = e instanceof ApiError ? e.status : -1;
    if (safeToRetry && (status === 0 || status === 500 || status === 502 || status === 503 || status === 504)) {
      await sleep(1500);
      return attempt<T>(method, path, body, signal);
    }
    throw e;
  }
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
  del: <T>(path: string) => request<T>('DELETE', path),
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
