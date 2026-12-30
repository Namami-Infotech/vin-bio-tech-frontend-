'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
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
  validatePincode,
  visibleFieldError,
} from '@/lib/validation';
import StateSelect from '@/components/StateSelect';
import { useToast } from '@/components/ToastContext';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';

const EMPTY_FORM = {
  company_name: '',
  gst_number: '',
  pan_number: '',
  msme_number: '',
  address: '',
  city: '',
  state: 'Maharashtra',
  state_code: '27',
  pincode: '',
  contact_person: '',
  contact_person_name: '',
  phone: '',
  email: '',
  is_active: true,
  notes: '',
};

export default function VendorsPage() {
  const { addToast } = useToast();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/vendors?search=${encodeURIComponent(search)}&page=${page}&limit=15`);
      setVendors(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, page, addToast]);

  useEffect(() => {
    const timer = setTimeout(fetchVendors, 250);
    return () => clearTimeout(timer);
  }, [fetchVendors]);

  const openCreate = () => {
    setEditingId(null);
    setSubmitted(false);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setSubmitted(false);
    setForm({
      company_name: v.company_name || '',
      gst_number: v.gst_number || '',
      pan_number: v.pan_number || '',
      msme_number: v.msme_number || '',
      address: v.address || '',
      city: v.city || '',
      state: v.state || 'Maharashtra',
      state_code: v.state_code || '27',
      pincode: v.pincode || '',
      contact_person: v.contact_person || '',
      contact_person_name: v.contact_person_name || '',
      phone: v.phone || '',
      email: v.email || '',
      is_active: v.is_active ?? true,
      notes: v.notes || '',
    });
    setModalOpen(true);
  };

  const handleStateChange = (code) => {
    const found = INDIAN_STATES.find((s) => s.code === code);
    setForm((prev) => ({ ...prev, state_code: code, state: found ? found.name : prev.state }));
  };

  const rawErrors = {
    company_name: validateLength(form.company_name, 'Company name', { required: true, min: 2, max: 180 }),
    gst_number: validateGst(form.gst_number, form.state_code, { label: 'GSTIN' }),
    msme_number: validateLength(form.msme_number, 'MSME / Udyam number', { max: 40 }),
    contact_person: validateLength(form.contact_person, 'Contact person role', { max: 120 }),
    contact_person_name: validateLength(form.contact_person_name, 'Contact person name', { required: true, min: 2, max: 120 }),
    phone: validatePhone(form.phone, { required: true, label: 'Phone number' }),
    email: validateEmail(form.email, { required: true, label: 'Email' }),
    address: validateLength(form.address, 'Address', { required: true, min: 3, max: 500 }),
    city: validateLength(form.city, 'City', { max: 100 }),
    pincode: validatePincode(form.pincode),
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
        await apiFetch(`/vendors/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        addToast('Vendor updated successfully');
      } else {
        await apiFetch('/vendors', { method: 'POST', body: JSON.stringify(form) });
        addToast('Vendor created successfully');
      }
      setModalOpen(false);
      fetchVendors();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v) => {
    if (!confirm(`Delete vendor "${v.company_name}"?`)) return;
    try {
      await apiFetch(`/vendors/${v.id}`, { method: 'DELETE' });
      addToast('Vendor deleted');
      fetchVendors();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'Vendor ID',
      render: (r) => <span className="font-mono text-xs font-semibold text-[#1D4ED8]">{r.vendor_code || '-'}</span>,
    },
    {
      header: 'Company Name',
      render: (r) => (
        <div>
          <Link href={`/vendors/${r.id}`} className="font-semibold text-slate-900 hover:text-blue-600">
            {r.company_name}
          </Link>
          <div className="text-xs text-slate-500">{r.city ? `${r.city}, ` : ''}{r.state} ({r.state_code})</div>
        </div>
      ),
    },
    { header: 'GSTIN', render: (r) => <span className="font-mono text-xs">{r.gst_number || 'Unregistered'}</span> },
    { header: 'MSME No.', render: (r) => <span className="text-xs text-slate-600">{r.msme_number || '-'}</span> },
    {
      header: 'Contact',
      render: (r) => (
        <div>
          <div className="text-sm text-slate-800">{r.contact_person_name}</div>
          <div className="text-xs text-slate-500">{r.phone} • {r.email}</div>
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
          <Link href={`/vendors/${r.id}`} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-600 hover:bg-blue-50" title="Details">
            <Eye className="w-4 h-4" />
          </Link>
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
      title="Vendor Management"
      subtitle="Manage suppliers, GSTIN, MSME registration, and contact details"
      actions={
        <button onClick={openCreate} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add Vendor</span>
        </button>
      }
    >
      <DataTable
        columns={columns}
        data={vendors}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search by vendor ID, company, GSTIN, MSME, contact, or email..."
        pagination={pagination}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Vendor' : 'Add New Vendor'} maxWidth="max-w-3xl">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="erp-label">Company Name *</label>
              <input
                required
                minLength={2}
                maxLength={180}
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                className={`erp-input ${inputErrorClass(fieldErrors.company_name)}`}
              />
              <FieldError error={fieldErrors.company_name} />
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
              <label className="erp-label">MSME / Udyam Number</label>
              <input
                maxLength={40}
                value={form.msme_number}
                onChange={(e) => setForm({ ...form, msme_number: e.target.value })}
                placeholder="UDYAM-MH-01-0012345"
                className={`erp-input ${inputErrorClass(fieldErrors.msme_number)}`}
              />
              <FieldError error={fieldErrors.msme_number} />
            </div>
            <div>
              <label className="erp-label">Contact Person Role / Title</label>
              <input
                maxLength={120}
                value={form.contact_person}
                onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                placeholder="e.g. Accounts Manager"
                className={`erp-input ${inputErrorClass(fieldErrors.contact_person)}`}
              />
              <FieldError error={fieldErrors.contact_person} />
            </div>
            <div>
              <label className="erp-label">Contact Person Name *</label>
              <input
                required
                minLength={2}
                maxLength={120}
                value={form.contact_person_name}
                onChange={(e) => setForm({ ...form, contact_person_name: e.target.value })}
                className={`erp-input ${inputErrorClass(fieldErrors.contact_person_name)}`}
              />
              <FieldError error={fieldErrors.contact_person_name} />
            </div>
            <div>
              <label className="erp-label">Phone *</label>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={10}
                placeholder="9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: sanitizeDigits(e.target.value, 10) })}
                className={`erp-input ${inputErrorClass(fieldErrors.phone)}`}
              />
              <FieldError error={fieldErrors.phone} />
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
            <div className="sm:col-span-2">
              <label className="erp-label">Address *</label>
              <textarea
                required
                minLength={3}
                maxLength={500}
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={`erp-input ${inputErrorClass(fieldErrors.address)}`}
              />
              <FieldError error={fieldErrors.address} />
            </div>
            <div>
              <label className="erp-label">State &amp; GST Code *</label>
              <StateSelect value={form.state_code} onChange={handleStateChange} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="erp-label">City</label>
                <input
                  maxLength={100}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className={`erp-input ${inputErrorClass(fieldErrors.city)}`}
                />
                <FieldError error={fieldErrors.city} />
              </div>
              <div>
                <label className="erp-label">Pincode</label>
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="400051"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: sanitizeDigits(e.target.value, 6) })}
                  className={`erp-input ${inputErrorClass(fieldErrors.pincode)}`}
                />
                <FieldError error={fieldErrors.pincode} />
              </div>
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
              <span>Active Vendor</span>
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
                {saving ? 'Saving...' : editingId ? 'Update Vendor' : 'Create Vendor'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
