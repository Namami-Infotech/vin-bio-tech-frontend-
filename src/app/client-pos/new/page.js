'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DocumentForm from '@/components/DocumentForm';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft } from 'lucide-react';

export default function NewClientPoPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      const res = await apiFetch('/client-pos', { method: 'POST', body: JSON.stringify(payload) });
      addToast(`Client PO ${res.data.po_number} created`);
      router.push(`/client-pos/${res.data.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Create PO to Client"
      subtitle="Auto-calculates Indian GST (CGST+SGST or IGST) based on place of supply"
      actions={
        <Link href="/client-pos" className="erp-btn erp-btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      }
    >
      <DocumentForm mode="client_po" onSubmit={handleSubmit} saving={saving} />
    </AppShell>
  );
}
