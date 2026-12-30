'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { useToast } from '@/components/ToastContext';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      addToast('Signed in to Vin World ERP');
    } catch (err) {
      addToast(err.message || 'Invalid credentials', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-[400px] erp-card p-7">
        <div className="flex items-center gap-3 mb-6 pb-5 border-b border-[var(--border-subtle)]">
          <div className="w-9 h-9 rounded-[var(--radius-btn)] bg-[var(--color-primary)] flex items-center justify-center text-white font-semibold text-xs tracking-wide">
            VW
          </div>
          <div>
            <h1 className="text-[16px] font-semibold tracking-[-0.01em] text-slate-900">Vin World ERP</h1>
            <p className="text-xs text-slate-500">Invoice &amp; Purchase Order Management</p>
          </div>
        </div>

        <h2 className="text-[15px] font-semibold text-slate-900 mb-1">Sign in to your account</h2>
        <p className="text-[13px] text-slate-500 mb-5">Enter your credentials to access the workspace.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="erp-label">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vinworld.com"
                className="erp-input pl-9"
              />
            </div>
          </div>

          <div>
            <label className="erp-label">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="erp-input pl-9"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="erp-btn erp-btn-primary w-full py-2.5"
          >
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
