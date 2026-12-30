'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';
import FieldError from '@/components/FieldError';
import { apiFetch } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import {
  firstError,
  inputErrorClass,
  validateLength,
  validateNumberRange,
  visibleFieldError,
} from '@/lib/validation';
import { useToast } from '@/components/ToastContext';
import { Plus, Trash2 } from 'lucide-react';

export default function PaymentsPage() {
  const { addToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [openInvoices, setOpenInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    invoice_id: '',
    payment_date: new Date().toISOString().slice(0, 10),
    amount: '',
    payment_method: 'bank_transfer',
    reference_number: '',
    notes: '',
  });

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/payments?search=${encodeURIComponent(search)}&payment_type=${typeFilter}&page=${page}&limit=15`);
      setPayments(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, page, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchPayments, 250);
    return () => clearTimeout(t);
  }, [fetchPayments]);

  const openModal = async () => {
    try {
      const res = await apiFetch('/invoices?limit=100');
      const unpaid = (res.data || []).filter((i) => Number(i.balance_due) > 0 && i.status !== 'cancelled');
      setOpenInvoices(unpaid);
      setSubmitted(false);
      setForm({
        invoice_id: '',
        payment_date: new Date().toISOString().slice(0, 10),
        amount: '',
        payment_method: 'bank_transfer',
        reference_number: '',
        notes: '',
      });
      setModalOpen(true);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleInvoiceSelect = (invId) => {
    const inv = openInvoices.find((i) => String(i.id) === String(invId));
    setForm((prev) => ({
      ...prev,
      invoice_id: invId,
      amount: inv ? String(inv.balance_due) : '',
    }));
  };

  const selectedInvoice = openInvoices.find((i) => String(i.id) === String(form.invoice_id));
  const maxAmount = selectedInvoice ? Number(selectedInvoice.balance_due) : Infinity;

  const rawErrors = {
    invoice_id: !form.invoice_id ? 'Please select an invoice' : null,
    payment_date: !form.payment_date ? 'Payment date is required' : null,
    amount: validateNumberRange(form.amount, 'Payment amount', { required: true, min: 0, strictMin: true, max: maxAmount }),
    reference_number: validateLength(form.reference_number, 'Reference / UTR', { max: 100 }),
    notes: validateLength(form.notes, 'Notes', { max: 500 }),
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
      await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          invoice_id: Number(form.invoice_id),
          amount: Number(form.amount),
        }),
      });
      addToast('Payment recorded successfully');
      setModalOpen(false);
      fetchPayments();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`Reverse payment ${p.payment_number}? This will restore the invoice balance.`)) return;
    try {
      await apiFetch(`/payments/${p.id}`, { method: 'DELETE' });
      addToast('Payment reversed');
      fetchPayments();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    { header: 'Payment #', render: (r) => <span className="font-semibold text-slate-900">{r.payment_number}</span> },
    {
      header: 'Invoice #',
      render: (r) => (
        <div>
          <div className="font-medium text-blue-700">{r.invoice?.invoice_number || '-'}</div>
          <div className="text-xs text-slate-500">
            {r.invoice?.client?.client_name || r.invoice?.vendor?.company_name || '-'}
          </div>
        </div>
      ),
    },
    { header: 'Type', render: (r) => <StatusBadge status={r.payment_type} /> },
    { header: 'Date', render: (r) => formatDate(r.payment_date) },
    { header: 'Method', render: (r) => <span className="text-xs uppercase">{r.payment_method.replace('_', ' ')}</span> },
    { header: 'Reference', render: (r) => r.reference_number || '-' },
    { header: 'Amount', render: (r) => <span className="font-semibold tabular-nums text-emerald-700">{formatCurrency(r.amount)}</span> },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (r) => (
        <button onClick={() => handleDelete(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-red-600 hover:bg-red-50" title="Reverse Payment">
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <AppShell
      title="Payments"
      subtitle="Track received client payments and outgoing vendor settlements"
      actions={
        <button onClick={openModal} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>Record Payment</span>
        </button>
      }
    >
      <DataTable
        columns={columns}
        data={payments}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search payment #, invoice #, or UTR..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="erp-input w-auto min-w-[150px]">
            <option value="">All Types</option>
            <option value="received">Received (Sales)</option>
            <option value="paid">Paid (Purchase)</option>
          </select>
        }
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="erp-label">Select Invoice *</label>
            <select required value={form.invoice_id} onChange={(e) => handleInvoiceSelect(e.target.value)} className={`erp-input ${inputErrorClass(fieldErrors.invoice_id)}`}>
              <option value="">-- Choose Unpaid / Partially Paid Invoice --</option>
              {openInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} ({inv.invoice_type.toUpperCase()}) — {inv.client?.client_name || inv.vendor?.company_name} — Due: {formatCurrency(inv.balance_due)}
                </option>
              ))}
            </select>
            <FieldError error={fieldErrors.invoice_id} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="erp-label">Payment Date *</label>
              <input type="date" required value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.payment_date)}`} />
              <FieldError error={fieldErrors.payment_date} />
            </div>
            <div>
              <label className="erp-label">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={selectedInvoice ? Number(selectedInvoice.balance_due) : undefined}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className={`erp-input tabular-nums ${inputErrorClass(fieldErrors.amount)}`}
              />
              <FieldError error={fieldErrors.amount} />
            </div>
            <div>
              <label className="erp-label">Method *</label>
              <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="erp-input">
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cheque">Cheque</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="erp-label">Reference / UTR</label>
              <input maxLength={100} value={form.reference_number} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.reference_number)}`} />
              <FieldError error={fieldErrors.reference_number} />
            </div>
          </div>
          <div>
            <label className="erp-label">Notes</label>
            <textarea rows={2} maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.notes)}`} />
            <FieldError error={fieldErrors.notes} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button type="button" onClick={() => setModalOpen(false)} className="erp-btn erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="erp-btn erp-btn-primary">{saving ? 'Saving...' : 'Save Payment'}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
