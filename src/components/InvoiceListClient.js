'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import { apiFetch, getPdfUrl } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { useToast } from '@/components/ToastContext';
import { Plus, Eye, Download, Trash2 } from 'lucide-react';

export default function InvoiceListClient({ invoiceType }) {
  const isSales = invoiceType === 'sales';
  const basePath = isSales ? '/sales-invoices' : '/purchase-invoices';
  const { addToast } = useToast();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(
        `/invoices?invoice_type=${invoiceType}&search=${encodeURIComponent(search)}&status=${statusFilter}&page=${page}&limit=15`
      );
      setInvoices(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [invoiceType, search, statusFilter, page, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchInvoices, 250);
    return () => clearTimeout(t);
  }, [fetchInvoices]);

  const handleDelete = async (inv) => {
    if (!confirm(`Delete invoice ${inv.invoice_number}?`)) return;
    try {
      await apiFetch(`/invoices/${inv.id}`, { method: 'DELETE' });
      addToast('Invoice deleted');
      fetchInvoices();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'Invoice #',
      render: (r) => (
        <Link href={`${basePath}/${r.id}`} className="font-semibold font-mono text-[13px] text-blue-700 hover:underline">
          {r.invoice_number}
        </Link>
      ),
    },
    {
      header: isSales ? 'Client' : 'Vendor',
      render: (r) => (isSales ? r.client?.client_name : r.vendor?.company_name) || '-',
    },
    { header: 'Invoice Date', render: (r) => formatDate(r.invoice_date) },
    { header: 'Due Date', render: (r) => formatDate(r.due_date) },
    { header: 'Grand Total', className: 'text-right', cellClassName: 'text-right', render: (r) => <span className="font-semibold tabular-nums">{formatCurrency(r.grand_total)}</span> },
    { header: 'Balance Due', className: 'text-right', cellClassName: 'text-right', render: (r) => <span className="tabular-nums text-amber-700 font-medium">{formatCurrency(r.balance_due)}</span> },
    { header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <Link href={`${basePath}/${r.id}`} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors" title="View & Record Payment"><Eye className="w-4 h-4" /></Link>
          <a href={getPdfUrl(`/invoices/${r.id}/pdf`)} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-[6px] text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors" title="Download PDF"><Download className="w-4 h-4" /></a>
          <button onClick={() => handleDelete(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer" title="Delete"><Trash2 className="w-4 h-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title={isSales ? 'Sales Invoices' : 'Purchase Invoices'}
      subtitle={isSales ? 'Client tax invoices, receivables, and payment tracking' : 'Vendor purchase bills, payables, and payment tracking'}
      actions={
        <Link href={`${basePath}/new`} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>New {isSales ? 'Sales' : 'Purchase'} Invoice</span>
        </Link>
      }
    >
      <DataTable
        columns={columns}
        data={invoices}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={`Search invoice # or ${isSales ? 'client' : 'vendor'}...`}
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="erp-input w-auto min-w-[150px]"
          >
            <option value="">All Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
        }
      />
    </AppShell>
  );
}
