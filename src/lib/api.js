const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('vin_world_token');
}

export function setToken(token) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('vin_world_token', token);
  }
}

export function clearToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('vin_world_token');
    localStorage.removeItem('vin_world_user');
  }
}

export function getCachedUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('vin_world_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user) {
  if (typeof window !== 'undefined' && user) {
    try {
      localStorage.setItem('vin_world_user', JSON.stringify(user));
    } catch {
      // ignore storage quota errors
    }
  }
}

export async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const { timeout = 15000, signal: externalSignal, ...fetchOptions } = options;
  const headers = {
    ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers || {}),
  };

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = timeout > 0 ? setTimeout(() => controller.abort(new Error('Request timed out')), timeout) : null;

  let res;
  try {
    res = await fetch(`${API_URL}${endpoint}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Server is taking too long to respond. Please try again.');
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (res.status === 401 && typeof window !== 'undefined' && !endpoint.startsWith('/auth/login')) {
    clearToken();
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    throw new Error('Session expired. Please sign in again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export function getPdfUrl(path) {
  const token = getToken();
  const base = API_URL;
  return `${base}${path}?token=${encodeURIComponent(token || '')}`;
}

export function getAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const baseOrigin = API_URL.replace(/\/api\/?$/, '');
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${baseOrigin}${normalized}`;
}
