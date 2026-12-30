'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthContext';
import { useToast } from '@/components/ToastContext';
import FieldError from '@/components/FieldError';
import { getAssetUrl } from '@/lib/api';
import {
  firstError,
  inputErrorClass,
  validateEmail,
  validateLength,
  visibleFieldError,
} from '@/lib/validation';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { login, branding } = useAuth();
  const { addToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const logoSrc = branding?.logo_url ? getAssetUrl(branding.logo_url) : '';
  const companyName = branding?.company_name || 'Vin World ERP';

  useEffect(() => {
    setLogoError(false);
  }, [logoSrc]);

  const rawErrors = {
    email: validateEmail(email, { required: true, label: 'Email' }),
    password: validateLength(password, 'Password', { required: true, min: 6, max: 128 }),
  };

  const fieldErrors = {
    email: visibleFieldError(rawErrors.email, email, submitted),
    password: visibleFieldError(rawErrors.password, password, submitted),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const error = firstError(...Object.values(rawErrors));
    if (error) {
      addToast(error, 'error');
      return;
    }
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
        <div className="flex items-center justify-center mb-6 pb-5 border-b border-[var(--border-subtle)]">
          {logoSrc && !logoError ? (
            <img
              src={logoSrc}
              alt={companyName}
              onError={() => setLogoError(true)}
              className="max-h-14 w-auto object-contain"
            />
          ) : (
            <h1 className="text-[18px] font-semibold tracking-[-0.01em] text-slate-900 truncate">
              {companyName}
            </h1>
          )}
        </div>

        <h2 className="text-[15px] font-semibold text-slate-900 mb-1">Sign in to your account</h2>
        <p className="text-[13px] text-slate-500 mb-5">Enter your credentials to access the workspace.</p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="erp-label">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                maxLength={150}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vinworld.com"
                className={`erp-input pl-9 ${inputErrorClass(fieldErrors.email)}`}
              />
            </div>
            <FieldError error={fieldErrors.email} />
          </div>

          <div>
            <label className="erp-label">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`erp-input pl-9 ${inputErrorClass(fieldErrors.password)}`}
              />
            </div>
            <FieldError error={fieldErrors.password} />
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
