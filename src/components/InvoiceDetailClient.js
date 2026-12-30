'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DocumentView from '@/components/DocumentView';
import Modal from '@/components/Modal';
import { apiFetch } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft, CreditCard } from 'lucide-react';

export default function InvoiceDetailClient({ invoiceType }) {
  const { id } = useParams();
  const isSales = invoiceType === 'sales';
  const basePath = isSales ? '/sales-invoices' : '/purchase-invoices';
  const { addToast } = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [savingPay, setSavingPay] = useState(false);
  const [payForm, setPayForm] = useState({
    payment_date: new Date().toISOString().slice(0, 10),
    amount: '',
    payment_method: 'bank_transfer',
    reference_number: '',
    notes: '',
  });

  const loadInvoice = useCallback(() => {
    setLoading(true);
    apiFetch(`/invoices/${id}`)
      .then((res) => {
        setInvoice(res.data);
        setPayForm((prev) => ({ ...prev, amount: String(res.data.balance_due || '') }));
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setSavingPay(true);
    try {
      await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({
          invoice_id: Number(id),
          ...payForm,
          amount: Number(payForm.amount),
        }),
      });
      addToast('Payment recorded successfully');
      setPayModalOpen(false);
      loadInvoice();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingPay(false);
    }
  };

  return (
    <AppShell
      title={invoice ? `${isSales ? 'Sales' : 'Purchase'} Invoice: ${invoice.invoice_number}` : 'Invoice Details'}
      actions={
        <Link href={basePath} className="erp-btn erp-btn-secondary no-print">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      }
    >
      {loading ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">Loading invoice...</div>
      ) : !invoice ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">Invoice not found.</div>
      ) : (
        <div className="space-y-6">
          <DocumentView
            docTitle={isSales ? '' : 'PURCHASE INVOICE'}
            docNumber={invoice.invoice_number}
            docDate={invoice.invoice_date}
            secondaryDateLabel="Due Date"
            secondaryDate={invoice.due_date}
            status={invoice.status}
            partyLabel={isSales ? 'Bill To (Client)' : 'Supplier (Vendor)'}
            party={isSales ? invoice.client : invoice.vendor}
            billingAddress={invoice.billing_address}
            shippingAddress={invoice.shipping_address}
            placeOfSupplyState={invoice.place_of_supply_state}
            placeOfSupplyCode={invoice.place_of_supply_code}
            taxType={invoice.tax_type}
            items={invoice.items}
            totals={invoice}
            company={invoice.company}
            pdfEndpoint={`/invoices/${invoice.id}/pdf`}
            extraActions={
              Number(invoice.balance_due) > 0 && (
                <button
                  onClick={() => setPayModalOpen(true)}
                  className="erp-btn erp-btn-success"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Record Payment</span>
                </button>
              )
            }
          />

          <div className="erp-section-card no-print">
            <div className="erp-section-header">
              Payment History
            </div>
            {(invoice.payments || []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No payments recorded for this invoice yet.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-default)] text-[11px] font-semibold text-slate-500 uppercase tracking-[0.05em]">
                    <th className="px-4 py-2.5">Payment #</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {invoice.payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                      <td className="px-4 py-2.5 font-medium text-slate-900 font-mono text-[13px]">{p.payment_number}</td>
                      <td className="px-4 py-2.5 text-[13.5px]">{formatDate(p.payment_date)}</td>
                      <td className="px-4 py-2.5 uppercase text-xs text-slate-600">{p.payment_method.replace('_', ' ')}</td>
                      <td className="px-4 py-2.5 text-slate-600 text-[13.5px]">{p.reference_number || '-'}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">{formatCurrency(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <Modal isOpen={payModalOpen} onClose={() => setPayModalOpen(false)} title="Record Payment">
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="erp-label">Payment Date *</label>
              <input type="date" required value={payForm.payment_date} onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Amount (₹) *</label>
              <input type="number" step="0.01" min="0.01" max={invoice?.balance_due} required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="erp-input tabular-nums" />
            </div>
            <div>
              <label className="erp-label">Payment Method *</label>
              <select value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })} className="erp-input">
                <option value="bank_transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                <option value="upi">UPI</option>
                <option value="cheque">Cheque</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="erp-label">Reference / UTR Number</label>
              <input value={payForm.reference_number} onChange={(e) => setPayForm({ ...payForm, reference_number: e.target.value })} className="erp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="erp-label">Notes</label>
              <textarea rows={2} value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} className="erp-input" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button type="button" onClick={() => setPayModalOpen(false)} className="erp-btn erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={savingPay} className="erp-btn erp-btn-success">
              {savingPay ? 'Recording...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
