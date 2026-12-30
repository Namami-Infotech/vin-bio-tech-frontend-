'use client';

import React, { useState, useEffect } from 'react';
import AppShell from '@/components/AppShell';
import FieldError from '@/components/FieldError';
import { apiFetch, getAssetUrl } from '@/lib/api';
import { useAuth } from '@/components/AuthContext';
import { INDIAN_STATES } from '@/lib/indianStates';
import {
  firstError,
  inputErrorClass,
  sanitizeDecimal,
  sanitizeDigits,
  validateEmail,
  validateGst,
  validateIfsc,
  validateLength,
  validateNumberRange,
  validatePan,
  validatePhone,
  validatePincode,
  visibleFieldError,
} from '@/lib/validation';
import StateSelect from '@/components/StateSelect';
import { useToast } from '@/components/ToastContext';
import { Save, Upload } from 'lucide-react';

export default function CompanySettingsPage() {
  const { addToast } = useToast();
  const { setBranding } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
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

  const rawErrors = {
    company_name: validateLength(form.company_name, 'Company name', { required: true, min: 2, max: 180 }),
    gstin: validateGst(form.gstin, form.state_code, { label: 'GSTIN' }),
    pan: validatePan(form.pan),
    msme_number: validateLength(form.msme_number, 'MSME number', { max: 40 }),
    registered_address: validateLength(form.registered_address, 'Registered address', { required: true, min: 3, max: 500 }),
    city: validateLength(form.city, 'City', { max: 100 }),
    pincode: validatePincode(form.pincode),
    email: validateEmail(form.email, { required: false, label: 'Email' }),
    phone: validatePhone(form.phone, { required: false, label: 'Phone number' }),
    default_gst_rate: validateNumberRange(form.default_gst_rate, 'Default GST rate', { required: true, min: 0, max: 100 }),
    bank_name: validateLength(form.bank_name, 'Bank name', { max: 150 }),
    bank_account_name: validateLength(form.bank_account_name, 'Account holder name', { max: 150 }),
    bank_account_number: validateLength(form.bank_account_number, 'Account number', { max: 50 }),
    bank_ifsc: validateIfsc(form.bank_ifsc),
    bank_branch: validateLength(form.bank_branch, 'Branch', { max: 150 }),
    sales_invoice_prefix: validateLength(form.sales_invoice_prefix, 'Sales invoice prefix', { required: true, min: 1, max: 30 }),
    purchase_invoice_prefix: validateLength(form.purchase_invoice_prefix, 'Purchase invoice prefix', { required: true, min: 1, max: 30 }),
    client_po_prefix: validateLength(form.client_po_prefix, 'Client PO prefix', { required: true, min: 1, max: 30 }),
    vendor_po_prefix: validateLength(form.vendor_po_prefix, 'Vendor PO prefix', { required: true, min: 1, max: 30 }),
    client_prefix: validateLength(form.client_prefix, 'Client ID prefix', { required: true, min: 1, max: 30 }),
    vendor_prefix: validateLength(form.vendor_prefix, 'Vendor ID prefix', { required: true, min: 1, max: 30 }),
    user_prefix: validateLength(form.user_prefix, 'User ID prefix', { required: true, min: 1, max: 30 }),
  };

  const fieldErrors = Object.fromEntries(
    Object.entries(rawErrors).map(([k, err]) => [k, visibleFieldError(err, form[k], submitted)])
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const error = firstError(...Object.values(rawErrors));
    if (error) {
      addToast(error, 'error');
      return;
    }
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
      <form onSubmit={handleSave} noValidate className="space-y-5">
        {/* Company Identity & Tax */}
        <div className="erp-section-card">
          <div className="erp-section-header">Company &amp; Statutory Details</div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="erp-label">Company Name *</label>
              <input required minLength={2} maxLength={180} value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.company_name)}`} />
              <FieldError error={fieldErrors.company_name} />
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
              <input
                maxLength={15}
                placeholder="27AAACV1234F1Z5"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                className={`erp-input font-mono uppercase ${inputErrorClass(fieldErrors.gstin)}`}
              />
              <FieldError error={fieldErrors.gstin} />
            </div>
            <div>
              <label className="erp-label">PAN</label>
              <input maxLength={10} placeholder="AAACV1234F" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} className={`erp-input font-mono uppercase ${inputErrorClass(fieldErrors.pan)}`} />
              <FieldError error={fieldErrors.pan} />
            </div>
            <div>
              <label className="erp-label">MSME Number</label>
              <input maxLength={40} value={form.msme_number} onChange={(e) => setForm({ ...form, msme_number: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.msme_number)}`} />
              <FieldError error={fieldErrors.msme_number} />
            </div>
            <div className="md:col-span-3">
              <label className="erp-label">Registered Address *</label>
              <textarea required minLength={3} maxLength={500} rows={2} value={form.registered_address} onChange={(e) => setForm({ ...form, registered_address: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.registered_address)}`} />
              <FieldError error={fieldErrors.registered_address} />
            </div>
            <div>
              <label className="erp-label">State &amp; GST Code *</label>
              <StateSelect value={form.state_code} onChange={handleStateChange} />
            </div>
            <div>
              <label className="erp-label">City</label>
              <input maxLength={100} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.city)}`} />
              <FieldError error={fieldErrors.city} />
            </div>
            <div>
              <label className="erp-label">Pincode</label>
              <input type="text" maxLength={6} inputMode="numeric" placeholder="400051" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: sanitizeDigits(e.target.value, 6) })} className={`erp-input ${inputErrorClass(fieldErrors.pincode)}`} />
              <FieldError error={fieldErrors.pincode} />
            </div>
            <div>
              <label className="erp-label">Email</label>
              <input type="email" maxLength={150} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.email)}`} />
              <FieldError error={fieldErrors.email} />
            </div>
            <div>
              <label className="erp-label">Phone</label>
              <input type="text" inputMode="numeric" maxLength={10} placeholder="9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: sanitizeDigits(e.target.value, 10) })} className={`erp-input ${inputErrorClass(fieldErrors.phone)}`} />
              <FieldError error={fieldErrors.phone} />
            </div>
            <div>
              <label className="erp-label">Default GST Rate (%)</label>
              <input type="text" inputMode="decimal" maxLength={6} value={form.default_gst_rate} onChange={(e) => setForm({ ...form, default_gst_rate: sanitizeDecimal(e.target.value, 2) })} className={`erp-input ${inputErrorClass(fieldErrors.default_gst_rate)}`} />
              <FieldError error={fieldErrors.default_gst_rate} />
            </div>
          </div>
        </div>

        {/* Bank Details */}
        <div className="erp-section-card">
          <div className="erp-section-header">Bank Details</div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="erp-label">Bank Name</label>
              <input maxLength={150} value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.bank_name)}`} />
              <FieldError error={fieldErrors.bank_name} />
            </div>
            <div>
              <label className="erp-label">Account Holder Name</label>
              <input maxLength={150} value={form.bank_account_name} onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.bank_account_name)}`} />
              <FieldError error={fieldErrors.bank_account_name} />
            </div>
            <div>
              <label className="erp-label">Account Number</label>
              <input type="text" maxLength={18} inputMode="numeric" value={form.bank_account_number} onChange={(e) => setForm({ ...form, bank_account_number: sanitizeDigits(e.target.value, 18) })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.bank_account_number)}`} />
              <FieldError error={fieldErrors.bank_account_number} />
            </div>
            <div>
              <label className="erp-label">IFSC Code</label>
              <input maxLength={11} placeholder="HDFC0000060" value={form.bank_ifsc} onChange={(e) => setForm({ ...form, bank_ifsc: e.target.value.toUpperCase() })} className={`erp-input font-mono uppercase ${inputErrorClass(fieldErrors.bank_ifsc)}`} />
              <FieldError error={fieldErrors.bank_ifsc} />
            </div>
            <div>
              <label className="erp-label">Branch</label>
              <input maxLength={150} value={form.bank_branch} onChange={(e) => setForm({ ...form, bank_branch: e.target.value })} className={`erp-input ${inputErrorClass(fieldErrors.bank_branch)}`} />
              <FieldError error={fieldErrors.bank_branch} />
            </div>
          </div>
        </div>

        {/* Numbering & PDF Customization */}
        <div className="erp-section-card">
          <div className="erp-section-header">Document Prefixes, Terms &amp; PDF Template</div>
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="erp-label">Sales Invoice Prefix *</label>
                <input required maxLength={30} value={form.sales_invoice_prefix} onChange={(e) => setForm({ ...form, sales_invoice_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.sales_invoice_prefix)}`} />
                <FieldError error={fieldErrors.sales_invoice_prefix} />
              </div>
              <div>
                <label className="erp-label">Purchase Invoice Prefix *</label>
                <input required maxLength={30} value={form.purchase_invoice_prefix} onChange={(e) => setForm({ ...form, purchase_invoice_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.purchase_invoice_prefix)}`} />
                <FieldError error={fieldErrors.purchase_invoice_prefix} />
              </div>
              <div>
                <label className="erp-label">Client PO Prefix *</label>
                <input required maxLength={30} value={form.client_po_prefix} onChange={(e) => setForm({ ...form, client_po_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.client_po_prefix)}`} />
                <FieldError error={fieldErrors.client_po_prefix} />
              </div>
              <div>
                <label className="erp-label">Vendor PO Prefix *</label>
                <input required maxLength={30} value={form.vendor_po_prefix} onChange={(e) => setForm({ ...form, vendor_po_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.vendor_po_prefix)}`} />
                <FieldError error={fieldErrors.vendor_po_prefix} />
              </div>
              <div>
                <label className="erp-label">Client ID Prefix *</label>
                <input required maxLength={30} value={form.client_prefix} onChange={(e) => setForm({ ...form, client_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.client_prefix)}`} />
                <FieldError error={fieldErrors.client_prefix} />
              </div>
              <div>
                <label className="erp-label">Vendor ID Prefix *</label>
                <input required maxLength={30} value={form.vendor_prefix} onChange={(e) => setForm({ ...form, vendor_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.vendor_prefix)}`} />
                <FieldError error={fieldErrors.vendor_prefix} />
              </div>
              <div>
                <label className="erp-label">User ID Prefix *</label>
                <input required maxLength={30} value={form.user_prefix} onChange={(e) => setForm({ ...form, user_prefix: e.target.value })} className={`erp-input font-mono ${inputErrorClass(fieldErrors.user_prefix)}`} />
                <FieldError error={fieldErrors.user_prefix} />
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
