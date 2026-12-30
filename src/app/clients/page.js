'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';
import FieldError from '@/components/FieldError';
import { apiFetch } from '@/lib/api';
import { INDIAN_STATES } from '@/lib/indianStates';
import {
  firstError,
  inputErrorClass,
  sanitizeDigits,
  validateEmail,
  validateGst,
  validateLength,
  validatePhone,
  visibleFieldError,
} from '@/lib/validation';
import StateSelect from '@/components/StateSelect';
import { useToast } from '@/components/ToastContext';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const EMPTY_FORM = {
  client_name: '',
  email: '',
  phone_number: '',
  gst_number: '',
  pan_number: '',
  billing_address: '',
  shipping_address: '',
  city: '',
  state: 'Maharashtra',
  state_code: '27',
  pincode: '',
  contact_person: '',
  is_active: true,
  notes: '',
};

export default function ClientsPage() {
  const { addToast } = useToast();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/clients?search=${encodeURIComponent(search)}&page=${page}&limit=15`);
      setClients(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, page, addToast]);

  useEffect(() => {
    const timer = setTimeout(fetchClients, 250);
    return () => clearTimeout(timer);
  }, [fetchClients]);

  const openCreate = () => {
    setEditingId(null);
    setSubmitted(false);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setSubmitted(false);
    setForm({
      client_name: c.client_name || '',
      email: c.email || '',
      phone_number: c.phone_number || '',
      gst_number: c.gst_number || '',
      pan_number: c.pan_number || '',
      billing_address: c.billing_address || '',
      shipping_address: c.shipping_address || '',
      city: c.city || '',
      state: c.state || 'Maharashtra',
      state_code: c.state_code || '27',
      pincode: c.pincode || '',
      contact_person: c.contact_person || '',
      is_active: c.is_active ?? true,
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const handleStateChange = (code) => {
    const found = INDIAN_STATES.find((s) => s.code === code);
    setForm((prev) => ({ ...prev, state_code: code, state: found ? found.name : prev.state }));
  };

  const rawErrors = {
    client_name: validateLength(form.client_name, 'Client name', { required: true, min: 2, max: 180 }),
    contact_person: validateLength(form.contact_person, 'Contact person', { required: true, min: 2, max: 120 }),
    gst_number: validateGst(form.gst_number, form.state_code, { label: 'GSTIN' }),
    email: validateEmail(form.email, { required: true, label: 'Email' }),
    phone_number: validatePhone(form.phone_number, { required: true, label: 'Phone number' }),
  };

  const fieldErrors = {
    client_name: visibleFieldError(rawErrors.client_name, form.client_name, submitted),
    contact_person: visibleFieldError(rawErrors.contact_person, form.contact_person, submitted),
    gst_number: visibleFieldError(rawErrors.gst_number, form.gst_number, submitted),
    email: visibleFieldError(rawErrors.email, form.email, submitted),
    phone_number: visibleFieldError(rawErrors.phone_number, form.phone_number, submitted),
  };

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
        await apiFetch(`/clients/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        addToast('Client updated successfully');
      } else {
        await apiFetch('/clients', { method: 'POST', body: JSON.stringify(form) });
        addToast('Client created successfully');
      }
      setModalOpen(false);
      fetchClients();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!confirm(`Delete client "${c.client_name}"?`)) return;
    try {
      await apiFetch(`/clients/${c.id}`, { method: 'DELETE' });
      addToast('Client deleted');
      fetchClients();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'Client ID',
      render: (r) => <span className="font-mono text-xs font-semibold text-[#1D4ED8]">{r.client_code || '-'}</span>,
    },
    {
      header: 'Client Name',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{r.client_name}</div>
          <div className="text-xs text-slate-500">{r.city ? `${r.city}, ` : ''}{r.state} ({r.state_code})</div>
        </div>
      ),
    },
    { header: 'GSTIN', render: (r) => <span className="font-mono text-xs">{r.gst_number || 'Unregistered'}</span> },
    {
      header: 'Contact Person',
      render: (r) => (
        <div>
          <div className="text-sm text-slate-800">{r.contact_person}</div>
          <div className="text-xs text-slate-500">{r.phone_number} • {r.email}</div>
        </div>
      ),
    },
    { header: 'Status', render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} /> },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button onClick={() => openEdit(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-600 hover:bg-blue-50" title="Edit">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={() => handleDelete(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-red-600 hover:bg-red-50" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title="Client Management"
      subtitle="Manage customers, GSTIN, and contact details"
      actions={
        <button onClick={openCreate} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>
      }
    >
      <DataTable
        columns={columns}
        data={clients}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search by client ID, name, GSTIN, contact, or email..."
        pagination={pagination}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Client' : 'Add New Client'} maxWidth="max-w-3xl">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="erp-label">Client Name *</label>
              <input
                required
                minLength={2}
                maxLength={180}
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                className={`erp-input ${inputErrorClass(fieldErrors.client_name)}`}
              />
              <FieldError error={fieldErrors.client_name} />
            </div>
            <div>
              <label className="erp-label">Contact Person *</label>
              <input
                required
                minLength={2}
                maxLength={120}
                value={form.contact_person}
                onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                className={`erp-input ${inputErrorClass(fieldErrors.contact_person)}`}
              />
              <FieldError error={fieldErrors.contact_person} />
            </div>
            <div>
              <label className="erp-label">GST Number (GSTIN)</label>
              <input
                value={form.gst_number}
                onChange={(e) => setForm({ ...form, gst_number: e.target.value.toUpperCase() })}
                maxLength={15}
                placeholder="27AAACV1234F1Z5"
                className={`erp-input font-mono uppercase ${inputErrorClass(fieldErrors.gst_number)}`}
              />
              <FieldError error={fieldErrors.gst_number} />
            </div>
            <div>
              <label className="erp-label">Email *</label>
              <input
                type="email"
                required
                maxLength={150}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`erp-input ${inputErrorClass(fieldErrors.email)}`}
              />
              <FieldError error={fieldErrors.email} />
            </div>
            <div>
              <label className="erp-label">Phone Number *</label>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={10}
                placeholder="9876543210"
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: sanitizeDigits(e.target.value, 10) })}
                className={`erp-input ${inputErrorClass(fieldErrors.phone_number)}`}
              />
              <FieldError error={fieldErrors.phone_number} />
            </div>
            <div>
              <label className="erp-label">State &amp; GST Code *</label>
              <StateSelect value={form.state_code} onChange={handleStateChange} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-default)]">
            <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="rounded border-slate-300"
              />
              <span>Active Client</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="erp-btn erp-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="erp-btn erp-btn-primary"
              >
                {saving ? 'Saving...' : editingId ? 'Update Client' : 'Create Client'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
