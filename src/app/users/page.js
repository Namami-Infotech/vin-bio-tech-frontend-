'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '@/components/AppShell';
import DataTable from '@/components/DataTable';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';
import FieldError from '@/components/FieldError';
import { apiFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import {
  firstError,
  inputErrorClass,
  sanitizeDigits,
  validateEmail,
  validateLength,
  validatePhone,
  visibleFieldError,
} from '@/lib/validation';
import { useToast } from '@/components/ToastContext';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const EMPTY_FORM = { full_name: '', email: '', phone: '', password: '', role_id: '', is_active: true };

export default function UsersPage() {
  const { addToast } = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([
        apiFetch(`/users?search=${encodeURIComponent(search)}`),
        apiFetch('/roles'),
      ]);
      setUsers(uRes.data || []);
      setRoles(rRes.data || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 250);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const openCreate = () => {
    setEditingId(null);
    setSubmitted(false);
    setForm({ ...EMPTY_FORM, role_id: roles[0]?.id ? String(roles[0].id) : '' });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditingId(u.id);
    setSubmitted(false);
    setForm({
      full_name: u.full_name,
      email: u.email,
      phone: u.phone || '',
      password: '',
      role_id: String(u.role_id),
      is_active: !!u.is_active,
    });
    setModalOpen(true);
  };

  const rawErrors = {
    full_name: validateLength(form.full_name, 'Full name', { required: true, min: 2, max: 120 }),
    email: validateEmail(form.email, { required: true, label: 'Email' }),
    phone: validatePhone(form.phone, { required: false, label: 'Phone number' }),
    role_id: !form.role_id ? 'Role is required' : null,
    password: !editingId
      ? validateLength(form.password, 'Password', { required: true, min: 6, max: 128 })
      : form.password
      ? validateLength(form.password, 'Password', { required: false, min: 6, max: 128 })
      : null,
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
        await apiFetch(`/users/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        addToast('User updated');
      } else {
        await apiFetch('/users', { method: 'POST', body: JSON.stringify(form) });
        addToast('User created');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u) => {
    if (!confirm(`Delete user "${u.full_name}"?`)) return;
    try {
      await apiFetch(`/users/${u.id}`, { method: 'DELETE' });
      addToast('User deleted');
      fetchUsers();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const columns = [
    {
      header: 'User ID',
      render: (r) => <span className="font-mono text-xs font-semibold text-[#1D4ED8]">{r.user_code || '-'}</span>,
    },
    {
      header: 'User',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{r.full_name}</div>
          <div className="text-xs text-slate-500">{r.email}</div>
        </div>
      ),
    },
    { header: 'Phone', render: (r) => r.phone || '-' },
    {
      header: 'Role',
      render: (r) => (
        <span className="px-2 py-0.5 rounded-[4px] text-[11.5px] font-medium bg-[#F1F3F6] text-slate-700 border border-[#E2E6EC]">
          {r.role?.name}
        </span>
      ),
    },
    { header: 'Last Login', render: (r) => formatDate(r.last_login_at) },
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
      title="User Management"
      subtitle="Manage ERP users and role-based access control"
      actions={
        <button onClick={openCreate} className="erp-btn erp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      }
    >
      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search users by ID, name or email..."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit User' : 'Add User'}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="erp-label">Full Name *</label>
              <input required minLength={2} maxLength={120} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.full_name)}`} />
              <FieldError error={fieldErrors.full_name} />
            </div>
            <div>
              <label className="erp-label">Email *</label>
              <input type="email" required maxLength={150} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.email)}`} />
              <FieldError error={fieldErrors.email} />
            </div>
            <div>
              <label className="erp-label">Phone</label>
              <input type="text" inputMode="numeric" maxLength={10} placeholder="9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: sanitizeDigits(e.target.value, 10) })} className={`erp-input ${inputErrorClass(fieldErrors.phone)}`} />
              <FieldError error={fieldErrors.phone} />
            </div>
            <div>
              <label className="erp-label">Role *</label>
              <select required value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.role_id)}`}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
              <FieldError error={fieldErrors.role_id} />
            </div>
            <div>
              <label className="erp-label">
                Password {editingId ? '(Leave blank to keep)' : '*'}
              </label>
              <input type="password" required={!editingId} minLength={6} maxLength={128} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.password)}`} />
              <FieldError error={fieldErrors.password} />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded border-slate-300" />
            <span>Active Account</span>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button type="button" onClick={() => setModalOpen(false)} className="erp-btn erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="erp-btn erp-btn-primary">{saving ? 'Saving...' : 'Save User'}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
