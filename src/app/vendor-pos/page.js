'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import { apiFetch, getPdfUrl } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { useToast } from '@/components/ToastContext';
import { Plus, Eye, Pencil, Copy, Download, Trash2, FilePlus2 } from 'lucide-react';

export default function VendorPosPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchPos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/vendor-pos?search=${encodeURIComponent(search)}&status=${statusFilter}&page=${page}&limit=15`);
      setPos(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchPos, 250);
    return () => clearTimeout(t);
  }, [fetchPos]);

  const handleDuplicate = async (po) => {
    try {
      const res = await apiFetch(`/vendor-pos/${po.id}/duplicate`, { method: 'POST' });
      addToast(`Duplicated as ${res.data.po_number}`);
      fetchPos();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleConvertToInvoice = async (po) => {
    if (!confirm(`Generate Purchase Invoice from PO ${po.po_number}?`)) return;
    try {
      const res = await apiFetch(`/invoices/from-vendor-po/${po.id}`, { method: 'POST', body: JSON.stringify({}) });
      addToast(`Purchase Invoice ${res.data.invoice_number} created`);
      router.push(`/purchase-invoices/${res.data.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = async (po) => {
    if (!confirm(`Delete Vendor PO ${po.po_number}?`)) return;
    try {
      await apiFetch(`/vendor-pos/${po.id}`, { method: 'DELETE' });
      addToast('Vendor PO deleted');
      fetchPos();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'PO Number',
      render: (r) => (
        <Link href={`/vendor-pos/${r.id}`} className="font-semibold font-mono text-[13px] text-blue-700 hover:underline">
          {r.po_number}
        </Link>
      ),
    },
    { header: 'Vendor', render: (r) => r.vendor?.company_name || '-' },
    { header: 'PO Date', render: (r) => formatDate(r.po_date) },
    { header: 'Tax Type', render: (r) => <span className="text-xs font-mono text-slate-600">{r.tax_type === 'CGST_SGST' ? 'CGST+SGST' : 'IGST'}</span> },
    { header: 'Grand Total', className: 'text-right', cellClassName: 'text-right', render: (r) => <span className="font-semibold tabular-nums">{formatCurrency(r.grand_total)}</span> },
    { header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <Link href={`/vendor-pos/${r.id}`} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-600 hover:bg-blue-50" title="View"><Eye className="w-4 h-4" /></Link>
          <Link href={`/vendor-pos/${r.id}/edit`} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-600 hover:bg-blue-50" title="Edit"><Pencil className="w-4 h-4" /></Link>
          <button onClick={() => handleDuplicate(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-blue-600 hover:bg-blue-50" title="Duplicate"><Copy className="w-4 h-4" /></button>
          {r.status !== 'invoiced' && r.status !== 'cancelled' && (
            <button onClick={() => handleConvertToInvoice(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-emerald-600 hover:bg-emerald-50" title="Generate Purchase Invoice"><FilePlus2 className="w-4 h-4" /></button>
          )}
          <a href={getPdfUrl(`/vendor-pos/${r.id}/pdf`)} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-[6px] text-slate-500 hover:text-slate-900 hover:bg-slate-100" title="Download PDF"><Download className="w-4 h-4" /></a>
          <button onClick={() => handleDelete(r)} className="p-1.5 rounded-[6px] text-slate-500 hover:text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="w-4 h-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title="PO to Vendor"
      subtitle="Issue purchase orders to vendors and convert them into purchase invoices"
      actions={
        <Link href="/vendor-pos/new" className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>New Vendor PO</span>
        </Link>
      }
    >
      <DataTable
        columns={columns}
        data={pos}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search PO number or vendor..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="erp-input w-auto min-w-[150px]"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="issued">Issued</option>
            <option value="received">Received</option>
            <option value="invoiced">Invoiced</option>
            <option value="cancelled">Cancelled</option>
          </select>
        }
      />
    </AppShell>
  );
}
