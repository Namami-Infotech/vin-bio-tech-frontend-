'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DocumentForm from '@/components/DocumentForm';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft } from 'lucide-react';

export default function NewSalesInvoicePage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      const res = await apiFetch('/invoices', { method: 'POST', body: JSON.stringify(payload) });
      addToast(`Sales Invoice ${res.data.invoice_number} created`);
      router.push(`/sales-invoices/${res.data.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Create Sales Invoice"
      subtitle="Generate a GST tax invoice for a client"
      actions={
        <Link href="/sales-invoices" className="erp-btn erp-btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      }
    >
      <DocumentForm mode="sales_invoice" onSubmit={handleSubmit} saving={saving} />
    </AppShell>
  );
}
