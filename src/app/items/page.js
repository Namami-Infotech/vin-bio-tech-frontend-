'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { firstError, validateLength, validateNumberRange } from '@/lib/validation';
import { useToast } from '@/components/ToastContext';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const EMPTY_FORM = {
  sku: '',
  name: '',
  description: '',
  item_type: 'product',
  hsn_sac: '',
  unit: 'NOS',
  sale_price: '0',
  purchase_price: '0',
  gst_rate: '18',
  is_active: true,
};

export default function ItemsPage() {
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [taxRates, setTaxRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/items?search=${encodeURIComponent(search)}&page=${page}&limit=15`);
      setItems(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, page, addToast]);

  useEffect(() => {
    apiFetch('/tax-rates').then((r) => setTaxRates(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchItems, 250);
    return () => clearTimeout(t);
  }, [fetchItems]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (i) => {
    setEditingId(i.id);
    setForm({
      sku: i.sku || '',
      name: i.name || '',
      description: i.description || '',
      item_type: i.item_type || 'product',
      hsn_sac: i.hsn_sac || '',
      unit: i.unit || 'NOS',
      sale_price: String(i.sale_price ?? '0'),
      purchase_price: String(i.purchase_price ?? '0'),
      gst_rate: String(i.gst_rate ?? '18'),
      is_active: i.is_active ?? true,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = firstError(
      validateLength(form.sku, 'SKU', { required: true, min: 1, max: 60 }),
      validateLength(form.name, 'Item name', { required: true, min: 2, max: 180 }),
      validateLength(form.hsn_sac, 'HSN / SAC code', { required: true, min: 2, max: 20 }),
      validateLength(form.unit, 'Unit', { required: true, min: 1, max: 30 }),
      validateNumberRange(form.sale_price, 'Sale price', { required: true, min: 0 }),
      validateNumberRange(form.purchase_price, 'Purchase price', { required: true, min: 0 }),
      validateNumberRange(form.gst_rate, 'GST rate', { required: true, min: 0, max: 100 })
    );
    if (error) {
      addToast(error, 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/items/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        addToast('Item updated successfully');
      } else {
        await apiFetch('/items', { method: 'POST', body: JSON.stringify(form) });
        addToast('Item created successfully');
      }
      setModalOpen(false);
      fetchItems();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (i) => {
    if (!confirm(`Delete item "${i.name}"?`)) return;
    try {
      await apiFetch(`/items/${i.id}`, { method: 'DELETE' });
      addToast('Item deleted');
      fetchItems();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'SKU & Item Name',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{r.name}</div>
          <div className="text-xs text-slate-500 font-mono">{r.sku} • {r.item_type.toUpperCase()}</div>
        </div>
      ),
    },
    { header: 'HSN / SAC', render: (r) => <span className="font-mono text-xs">{r.hsn_sac}</span> },
    { header: 'Unit', accessor: 'unit' },
    { header: 'Sale Price', render: (r) => <span className="tabular-nums font-medium">{formatCurrency(r.sale_price)}</span> },
    { header: 'Purchase Price', render: (r) => <span className="tabular-nums text-slate-600">{formatCurrency(r.purchase_price)}</span> },
    { header: 'GST Rate', render: (r) => <span className="tabular-nums">{Number(r.gst_rate)}%</span> },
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
      title="Products & Services"
      subtitle="Manage catalog items, HSN/SAC codes, pricing, and default GST slabs"
      actions={
        <button onClick={openCreate} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add Item</span>
        </button>
      }
    >
      <DataTable
        columns={columns}
        data={items}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search by name, SKU, or HSN/SAC..."
        pagination={pagination}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Item' : 'Add New Item'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="erp-label">SKU *</label>
              <input required minLength={1} maxLength={60} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="erp-input font-mono" />
            </div>
            <div>
              <label className="erp-label">Type *</label>
              <select value={form.item_type} onChange={(e) => setForm({ ...form, item_type: e.target.value })} className="erp-input">
                <option value="product">Product</option>
                <option value="service">Service</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="erp-label">Item Name *</label>
              <input required minLength={2} maxLength={180} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="erp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="erp-label">Description</label>
              <textarea rows={2} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">HSN / SAC Code *</label>
              <input required minLength={2} maxLength={20} value={form.hsn_sac} onChange={(e) => setForm({ ...form, hsn_sac: e.target.value })} className="erp-input font-mono" />
            </div>
            <div>
              <label className="erp-label">Unit *</label>
              <input required minLength={1} maxLength={30} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="NOS, KG, HRS, BOX" className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Sale Price (₹) *</label>
              <input type="number" step="0.01" min="0" required value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} className="erp-input tabular-nums" />
            </div>
            <div>
              <label className="erp-label">Purchase Price (₹) *</label>
              <input type="number" step="0.01" min="0" required value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} className="erp-input tabular-nums" />
            </div>
            <div>
              <label className="erp-label">GST Rate (%) *</label>
              <select value={form.gst_rate} onChange={(e) => setForm({ ...form, gst_rate: e.target.value })} className="erp-input">
                {taxRates.length > 0 ? (
                  taxRates.map((t) => (
                    <option key={t.id} value={Number(t.rate)}>{t.name} ({Number(t.rate)}%)</option>
                  ))
                ) : (
                  <>
                    <option value="0">0%</option>
                    <option value="5">5%</option>
                    <option value="12">12%</option>
                    <option value="18">18%</option>
                    <option value="28">28%</option>
                  </>
                )}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button type="button" onClick={() => setModalOpen(false)} className="erp-btn erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="erp-btn erp-btn-primary">{saving ? 'Saving...' : 'Save Item'}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
