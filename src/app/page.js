'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';

export default function HomePage() {
  const { user, loading, hasPermission } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }

    const fallbackRoutes = [
      { href: '/sales-invoices', perm: 'invoices:read' },
      { href: '/clients', perm: 'clients:read' },
      { href: '/vendors', perm: 'vendors:read' },
      { href: '/client-pos', perm: 'client_pos:read' },
      { href: '/vendor-pos', perm: 'vendor_pos:read' },
      { href: '/purchase-invoices', perm: 'invoices:read' },
      { href: '/settings', perm: 'settings:read' },
    ];

    const target = fallbackRoutes.find((r) => hasPermission(r.perm))?.href || '/sales-invoices';
    router.replace(target);
  }, [user, loading, hasPermission, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)]">
      <div className="w-7 h-7 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
