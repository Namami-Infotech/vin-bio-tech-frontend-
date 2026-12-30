'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthContext';
import { getAssetUrl } from '@/lib/api';
import {
  Building2,
  Users,
  FileText,
  ClipboardList,
  Receipt,
  FileCheck2,
  Settings,
  Percent,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'Masters',
    items: [
      { name: 'Clients', href: '/clients', icon: Users, perm: 'clients:read' },
      { name: 'Vendors', href: '/vendors', icon: Building2, perm: 'vendors:read' },
    ],
  },
  {
    label: 'Orders & Billing',
    items: [
      { name: 'PO to Client', href: '/client-pos', icon: ClipboardList, perm: 'client_pos:read' },
      { name: 'PO to Vendor', href: '/vendor-pos', icon: FileText, perm: 'vendor_pos:read' },
      { name: 'Sales Invoices', href: '/sales-invoices', icon: Receipt, perm: 'invoices:read' },
      { name: 'Purchase Invoices', href: '/purchase-invoices', icon: FileCheck2, perm: 'invoices:read' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { name: 'Company Settings', href: '/settings', icon: Settings, perm: 'settings:read' },
      { name: 'Tax / GST Settings', href: '/tax-settings', icon: Percent, perm: 'tax_rates:read' },
      { name: 'User Management', href: '/users', icon: ShieldCheck, perm: 'users:read' },
    ],
  },
];

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, loading, logout, hasPermission, branding } = useAuth();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const logoSrc = branding?.logo_url ? getAssetUrl(branding.logo_url) : '';
  const companyName = branding?.company_name || 'Vin World';

  useEffect(() => {
    setLogoError(false);
  }, [logoSrc]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[13px] text-slate-500 font-medium">Loading Vin World ERP...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[var(--color-primary)] text-slate-300 w-60 border-r border-[var(--color-primary-border)]">
      <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-white/[0.08]">
        <Link href="/sales-invoices" className="flex items-center gap-2.5 group flex-1 min-w-0">
          {logoSrc && !logoError ? (
            <img
              src={logoSrc}
              alt={companyName}
              onError={() => setLogoError(true)}
              className="w-full h-10 rounded-[var(--radius-btn)] object-contain bg-white px-2 py-1"
            />
          ) : (
            <>
              <div className="w-7 h-7 rounded-[var(--radius-btn)] bg-[var(--color-secondary)] flex items-center justify-center font-semibold text-white text-xs tracking-wide shrink-0">
                VW
              </div>
              <div className="min-w-0">
                <div className="text-white font-semibold text-sm tracking-[-0.01em] leading-tight truncate">{companyName}</div>
                <div className="text-[10px] text-slate-400 tracking-[0.06em] uppercase">Invoice &amp; PO ERP</div>
              </div>
            </>
          )}
        </Link>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded-[6px] text-slate-400 hover:text-white hover:bg-white/10 shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => !i.perm || hasPermission(i.perm));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              <div className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400/80">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-[6px] text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-[#16324F] text-white'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#60A5FA]" />
                      )}
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#93C5FD]' : 'text-slate-400'}`} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-white/[0.08]">
        <div className="px-2.5 py-2 rounded-[6px] bg-white/[0.04] border border-white/[0.06] mb-1.5">
          <div className="text-[13px] font-medium text-white truncate">{user.full_name}</div>
          <div className="text-[11px] text-slate-400 truncate">{user.role?.name || 'User'}</div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] text-slate-300 hover:bg-red-500/15 hover:text-red-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-[6px] text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[17px] font-semibold tracking-[-0.015em] leading-snug text-slate-900 truncate">{title}</h1>
              {subtitle && <p className="text-[12.5px] font-normal leading-snug text-slate-500 truncate mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-5 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
