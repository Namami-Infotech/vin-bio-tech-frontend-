'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DocumentForm from '@/components/DocumentForm';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft } from 'lucide-react';

export default function EditClientPoPage() {
  const { id } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [po, setPo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch(`/client-pos/${id}`)
      .then((res) => setPo(res.data))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      await apiFetch(`/client-pos/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      addToast('Client PO updated');
      router.push(`/client-pos/${id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title={po ? `Edit Client PO: ${po.po_number}` : 'Edit Client PO'}
      actions={
        <Link href={`/client-pos/${id}`} className="erp-btn erp-btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      }
    >
      {loading ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">Loading...</div>
      ) : po ? (
        <DocumentForm mode="client_po" initialData={po} onSubmit={handleSubmit} saving={saving} />
      ) : null}
    </AppShell>
  );
}
