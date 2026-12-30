'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DocumentForm from '@/components/DocumentForm';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft } from 'lucide-react';

export default function NewPurchaseInvoicePage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      const res = await apiFetch('/invoices', { method: 'POST', body: JSON.stringify(payload) });
      addToast(`Purchase Invoice ${res.data.invoice_number} created`);
      router.push(`/purchase-invoices/${res.data.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Record Purchase Invoice"
      subtitle="Record an incoming vendor invoice with GST input tax credit breakdown"
      actions={
        <Link href="/purchase-invoices" className="erp-btn erp-btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      }
    >
      <DocumentForm mode="purchase_invoice" onSubmit={handleSubmit} saving={saving} />
    </AppShell>
  );
}
