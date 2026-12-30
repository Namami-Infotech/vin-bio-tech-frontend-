'use client';

import React, { useState, useEffect } from 'react';
import AppShell from '@/components/AppShell';
import { apiFetch, getAssetUrl } from '@/lib/api';
import { useAuth } from '@/components/AuthContext';
import { INDIAN_STATES } from '@/lib/indianStates';
import StateSelect from '@/components/StateSelect';
import { useToast } from '@/components/ToastContext';
import { Save, Upload } from 'lucide-react';

export default function CompanySettingsPage() {
  const { addToast } = useToast();
  const { setBranding } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [form, setForm] = useState({
    company_name: '',
    logo_url: '',
    gstin: '',
    pan: '',
    msme_number: '',
    registered_address: '',
    city: '',
    state: 'Maharashtra',
    state_code: '27',
    pincode: '',
    phone: '',
    email: '',
    website: '',
    bank_name: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: '',
    bank_branch: '',
    sales_invoice_prefix: 'VW-SI-',
    purchase_invoice_prefix: 'VW-PI-',
    client_po_prefix: 'VW-CPO-',
    vendor_po_prefix: 'VW-VPO-',
    client_prefix: 'VW-CL-',
    vendor_prefix: 'VW-VN-',
    user_prefix: 'VW-USR-',
    default_gst_rate: '18',
    invoice_terms: '',
    po_terms: '',
    pdf_primary_color: '#0F2942',
    pdf_accent_color: '#2563EB',
    pdf_show_bank_details: true,
    pdf_show_signature: true,
    pdf_footer_text: '',
  });

  useEffect(() => {
    apiFetch('/settings/company')
      .then((res) => {
        const s = res.data?.settings;
        if (s) {
          setForm({
            ...s,
            gstin: s.gstin || '',
            pan: s.pan || '',
            msme_number: s.msme_number || '',
            city: s.city || '',
            pincode: s.pincode || '',
            phone: s.phone || '',
            email: s.email || '',
            website: s.website || '',
            bank_name: s.bank_name || '',
            bank_account_name: s.bank_account_name || '',
            bank_account_number: s.bank_account_number || '',
            bank_ifsc: s.bank_ifsc || '',
            bank_branch: s.bank_branch || '',
            default_gst_rate: String(Number(s.default_gst_rate ?? 18)),
            client_prefix: s.client_prefix || 'VW-CL-',
            vendor_prefix: s.vendor_prefix || 'VW-VN-',
            user_prefix: s.user_prefix || 'VW-USR-',
            invoice_terms: s.invoice_terms || '',
            po_terms: s.po_terms || '',
            pdf_footer_text: s.pdf_footer_text || '',
          });
        }
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  const handleStateChange = (code) => {
    const found = INDIAN_STATES.find((s) => s.code === code);
    setForm((prev) => ({ ...prev, state_code: code, state: found ? found.name : prev.state }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const res = await apiFetch('/settings/logo', { method: 'POST', body: fd });
      const newLogoUrl = res.data.logo_url;
      setLogoError(false);
      setForm((prev) => ({ ...prev, logo_url: newLogoUrl }));
      setBranding((prev) => ({ ...prev, logo_url: newLogoUrl }));
      addToast('Company logo uploaded');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/settings/company', { method: 'PUT', body: JSON.stringify(form) });
      setBranding({
        company_name: form.company_name || 'Vin World',
        logo_url: form.logo_url || '',
      });
      addToast('Company settings saved');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Company Settings">
        <div className="erp-card p-8 text-center text-sm text-slate-500">Loading settings...</div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Company Settings"
      subtitle="Configure company identity, GSTIN, bank details, numbering prefixes, and PDF templates"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Company Identity & Tax */}
        <div className="erp-section-card">
          <div className="erp-section-header">Company &amp; Statutory Details</div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="erp-label">Company Name *</label>
              <input required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Company Logo</label>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-10 rounded-[6px] border border-[var(--border-default)] bg-white flex items-center justify-center overflow-hidden px-2">
                  {form.logo_url && !logoError ? (
                    <img
                      src={getAssetUrl(form.logo_url)}
                      alt={form.company_name || 'Company Logo'}
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-contain py-1"
                    />
                  ) : (
                    <span className="text-xs text-slate-400 truncate">No logo uploaded</span>
                  )}
                </div>
                <label
                  title={form.logo_url ? 'Change Logo' : 'Upload PNG/JPG'}
                  className="w-10 h-10 rounded-[6px] border border-[var(--border-default)] bg-white flex items-center justify-center cursor-pointer hover:bg-[var(--bg-subtle)] text-slate-600 shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>
            <div>
              <label className="erp-label">GSTIN</label>
              <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="erp-input font-mono uppercase" />
            </div>
            <div>
              <label className="erp-label">PAN</label>
              <input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} className="erp-input font-mono uppercase" />
            </div>
            <div>
              <label className="erp-label">MSME Number</label>
              <input value={form.msme_number} onChange={(e) => setForm({ ...form, msme_number: e.target.value })} className="erp-input" />
            </div>
            <div className="md:col-span-3">
              <label className="erp-label">Registered Address *</label>
              <textarea required rows={2} value={form.registered_address} onChange={(e) => setForm({ ...form, registered_address: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">State &amp; GST Code *</label>
              <StateSelect value={form.state_code} onChange={handleStateChange} />
            </div>
            <div>
              <label className="erp-label">City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Pincode</label>
              <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Default GST Rate (%)</label>
              <input type="number" step="0.01" value={form.default_gst_rate} onChange={(e) => setForm({ ...form, default_gst_rate: e.target.value })} className="erp-input" />
            </div>
          </div>
        </div>

        {/* Bank Details */}
        <div className="erp-section-card">
          <div className="erp-section-header">Bank Details</div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="erp-label">Bank Name</label>
              <input value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Account Holder Name</label>
              <input value={form.bank_account_name} onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="erp-label">Account Number</label>
              <input value={form.bank_account_number} onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })} className="erp-input font-mono" />
            </div>
            <div>
              <label className="erp-label">IFSC Code</label>
              <input value={form.bank_ifsc} onChange={(e) => setForm({ ...form, bank_ifsc: e.target.value.toUpperCase() })} className="erp-input font-mono uppercase" />
            </div>
            <div>
              <label className="erp-label">Branch</label>
              <input value={form.bank_branch} onChange={(e) => setForm({ ...form, bank_branch: e.target.value })} className="erp-input" />
            </div>
          </div>
        </div>

        {/* Numbering & PDF Customization */}
        <div className="erp-section-card">
          <div className="erp-section-header">Document Prefixes, Terms &amp; PDF Template</div>
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="erp-label">Sales Invoice Prefix</label>
                <input value={form.sales_invoice_prefix} onChange={(e) => setForm({ ...form, sales_invoice_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
              <div>
                <label className="erp-label">Purchase Invoice Prefix</label>
                <input value={form.purchase_invoice_prefix} onChange={(e) => setForm({ ...form, purchase_invoice_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
              <div>
                <label className="erp-label">Client PO Prefix</label>
                <input value={form.client_po_prefix} onChange={(e) => setForm({ ...form, client_po_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
              <div>
                <label className="erp-label">Vendor PO Prefix</label>
                <input value={form.vendor_po_prefix} onChange={(e) => setForm({ ...form, vendor_po_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
              <div>
                <label className="erp-label">Client ID Prefix</label>
                <input value={form.client_prefix} onChange={(e) => setForm({ ...form, client_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
              <div>
                <label className="erp-label">Vendor ID Prefix</label>
                <input value={form.vendor_prefix} onChange={(e) => setForm({ ...form, vendor_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
              <div>
                <label className="erp-label">User ID Prefix</label>
                <input value={form.user_prefix} onChange={(e) => setForm({ ...form, user_prefix: e.target.value })} className="erp-input font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="erp-label">Default Invoice Terms</label>
                <textarea rows={3} value={form.invoice_terms} onChange={(e) => setForm({ ...form, invoice_terms: e.target.value })} className="erp-input" />
              </div>
              <div>
                <label className="erp-label">Default PO Terms</label>
                <textarea rows={3} value={form.po_terms} onChange={(e) => setForm({ ...form, po_terms: e.target.value })} className="erp-input" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center pt-1">
              <div>
                <label className="erp-label">PDF Primary Color</label>
                <input type="color" value={form.pdf_primary_color} onChange={(e) => setForm({ ...form, pdf_primary_color: e.target.value })} className="h-9 w-20 rounded-[5px] border border-[var(--border-input)] bg-white p-0.5 cursor-pointer" />
              </div>
              <div>
                <label className="erp-label">PDF Accent Color</label>
                <input type="color" value={form.pdf_accent_color} onChange={(e) => setForm({ ...form, pdf_accent_color: e.target.value })} className="h-9 w-20 rounded-[5px] border border-[var(--border-input)] bg-white p-0.5 cursor-pointer" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={form.pdf_show_bank_details} onChange={(e) => setForm({ ...form, pdf_show_bank_details: e.target.checked })} className="rounded border-slate-300" />
                  <span>Show Bank Details on PDF</span>
                </label>
                <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={form.pdf_show_signature} onChange={(e) => setForm({ ...form, pdf_show_signature: e.target.checked })} className="rounded border-slate-300" />
                  <span>Show Authorized Signatory</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="erp-btn erp-btn-primary px-5 py-2.5">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Settings...' : 'Save Company Settings'}</span>
          </button>
        </div>
      </form>
    </AppShell>
  );
}
