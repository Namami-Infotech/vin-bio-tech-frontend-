'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { apiFetch, getAssetUrl, getToken, setToken, clearToken, getCachedUser, setCachedUser } from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [branding, setBranding] = useState({ company_name: 'Vin World', logo_url: '' });
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const loadBranding = useCallback(async () => {
    try {
      const res = await apiFetch('/settings/branding', { timeout: 8000 });
      if (res?.data) {
        setBranding({
          company_name: res.data.company_name || 'Vin World',
          logo_url: res.data.logo_url || '',
        });
      }
    } catch (_) {
      // ignore branding fetch errors
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const cached = getCachedUser();
    if (cached) {
      setUser(cached);
      setLoading(false);
    }

    try {
      const res = await apiFetch('/auth/me', { timeout: 8000 });
      setUser(res.data);
      setCachedUser(res.data);
      loadBranding();
    } catch (_) {
      if (!getToken() || !cached) {
        clearToken();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [loadBranding]);

  useEffect(() => {
    loadBranding();
    loadUser();
  }, [loadBranding, loadUser]);

  useEffect(() => {
    if (typeof document === 'undefined' || !branding?.logo_url) return;
    const iconUrl = getAssetUrl(branding.logo_url);
    if (!iconUrl) return;
    ['icon', 'shortcut icon', 'apple-touch-icon'].forEach((rel) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = iconUrl;
    });
  }, [branding?.logo_url]);

  useEffect(() => {
    if (!loading && !user && pathname !== '/login') {
      router.push('/login');
    }
  }, [loading, user, pathname, router]);

  const login = async (email, password) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.data.token);
    setCachedUser(res.data.user);
    setUser(res.data.user);
    loadBranding();
    router.push('/sales-invoices');
  };

  const logout = () => {
    clearToken();
    setUser(null);
    router.push('/login');
  };

  const hasPermission = (perm) => {
    if (!user?.role?.permissions) return false;
    const perms = user.role.permissions;
    return perms.includes('*') || perms.includes(perm);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasPermission, branding, setBranding, refreshBranding: loadBranding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
