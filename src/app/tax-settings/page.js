'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';
import FieldError from '@/components/FieldError';
import { apiFetch } from '@/lib/api';
import {
  firstError,
  inputErrorClass,
  sanitizeDecimal,
  validateLength,
  validateNumberRange,
  visibleFieldError,
} from '@/lib/validation';
import { useToast } from '@/components/ToastContext';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const EMPTY_FORM = { name: '', rate: '18', description: '', is_default: false, is_active: true };

export default function TaxSettingsPage() {
  const { addToast } = useToast();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/tax-rates');
      setRates(res.data || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  const openCreate = () => {
    setEditingId(null);
    setSubmitted(false);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setSubmitted(false);
    setForm({
      name: r.name,
      rate: String(Number(r.rate)),
      description: r.description || '',
      is_default: !!r.is_default,
      is_active: !!r.is_active,
    });
    setModalOpen(true);
  };

  const rawErrors = {
    name: validateLength(form.name, 'Tax slab name', { required: true, min: 2, max: 80 }),
    rate: validateNumberRange(form.rate, 'GST rate', { required: true, min: 0, max: 100 }),
    description: validateLength(form.description, 'Description', { max: 255 }),
  };

  const fieldErrors = Object.fromEntries(
    Object.entries(rawErrors).map(([k, err]) => [k, visibleFieldError(err, form[k], submitted)])
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const error = firstError(...Object.values(rawErrors));
    if (error) {
      addToast(error, 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/tax-rates/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        addToast('GST rate updated');
      } else {
        await apiFetch('/tax-rates', { method: 'POST', body: JSON.stringify(form) });
        addToast('GST rate created');
      }
      setModalOpen(false);
      fetchRates();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    if (!confirm(`Delete tax rate "${r.name}"?`)) return;
    try {
      await apiFetch(`/tax-rates/${r.id}`, { method: 'DELETE' });
      addToast('Tax rate deleted');
      fetchRates();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'Tax Name',
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-900">{r.name}</span>
          {r.is_default && <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#EFF6FF] text-[#1D4ED8] rounded-[4px] border border-blue-200/80">DEFAULT</span>}
        </div>
      ),
    },
    { header: 'Total GST', render: (r) => <span className="tabular-nums font-medium">{Number(r.rate)}%</span> },
    { header: 'CGST', render: (r) => <span className="tabular-nums">{Number(r.cgst_rate)}%</span> },
    { header: 'SGST', render: (r) => <span className="tabular-nums">{Number(r.sgst_rate)}%</span> },
    { header: 'IGST', render: (r) => <span className="tabular-nums">{Number(r.igst_rate)}%</span> },
    { header: 'Status', render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} /> },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button onClick={() => openEdit(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-600 hover:bg-blue-50"><Pencil className="w-4 h-4" /></button>
          <button onClick={() => handleDelete(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title="Tax / GST Settings"
      subtitle="Configure Indian GST tax slabs (CGST, SGST, and IGST splits)"
      actions={
        <button onClick={openCreate} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add GST Rate</span>
        </button>
      }
    >
      <DataTable columns={columns} data={rates} loading={loading} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit GST Rate' : 'Add GST Rate'}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="erp-label">Tax Slab Name *</label>
            <input required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. GST 18%" className={`erp-input ${inputErrorClass(fieldErrors.name)}`} />
            <FieldError error={fieldErrors.name} />
          </div>
          <div>
            <label className="erp-label">Total GST Rate (%) *</label>
            <input type="text" inputMode="decimal" maxLength={6} required value={form.rate} onChange={(e) => setForm({ ...form, rate: sanitizeDecimal(e.target.value, 2) })} className={`erp-input tabular-nums ${inputErrorClass(fieldErrors.rate)}`} />
            <FieldError error={fieldErrors.rate} />
            <p className="text-xs text-slate-500 mt-1">
              Auto-split: CGST {Number(form.rate || 0) / 2}% + SGST {Number(form.rate || 0) / 2}% | IGST {Number(form.rate || 0)}%
            </p>
          </div>
          <div>
            <label className="erp-label">Description</label>
            <input maxLength={255} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.description)}`} />
            <FieldError error={fieldErrors.description} />
          </div>
          <div className="flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="rounded border-slate-300" />
              <span>Default GST Slab</span>
            </label>
            <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded border-slate-300" />
              <span>Active</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button type="button" onClick={() => setModalOpen(false)} className="erp-btn erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="erp-btn erp-btn-primary">{saving ? 'Saving...' : 'Save Rate'}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
