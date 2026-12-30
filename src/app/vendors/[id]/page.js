'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import StatusBadge from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft, Building2, Mail, Phone, MapPin } from 'lucide-react';

export default function VendorDetailsPage() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/vendors/${id}`)
      .then((res) => setVendor(res.data))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  return (
    <AppShell
      title={vendor ? vendor.company_name : 'Vendor Details'}
      subtitle="Vendor profile, purchase orders, and purchase invoices"
      actions={
        <Link
          href="/vendors"
          className="erp-btn erp-btn-secondary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Vendors</span>
        </Link>
      }
    >
      {loading ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">Loading vendor...</div>
      ) : !vendor ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">Vendor not found.</div>
      ) : (
        <div className="space-y-6">
          <div className="erp-card p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Building2 className="w-4 h-4 text-slate-500" />
                <span>Business Details</span>
              </div>
              <p className="text-[13.5px] text-slate-600">GSTIN: <span className="font-mono text-slate-900">{vendor.gst_number || 'Unregistered'}</span></p>
              <p className="text-[13.5px] text-slate-600">MSME: <span className="text-slate-900">{vendor.msme_number || '-'}</span></p>
              <StatusBadge status={vendor.is_active ? 'active' : 'inactive'} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Phone className="w-4 h-4 text-slate-500" />
                <span>Primary Contact</span>
              </div>
              <p className="text-[13.5px] font-medium text-slate-900">{vendor.contact_person_name}</p>
              {vendor.contact_person && <p className="text-xs text-slate-500">{vendor.contact_person}</p>}
              <p className="text-[13.5px] text-slate-600 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {vendor.email}</p>
              <p className="text-[13.5px] text-slate-600">{vendor.phone}</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <MapPin className="w-4 h-4 text-slate-500" />
                <span>Registered Address</span>
              </div>
              <p className="text-[13.5px] text-slate-600 whitespace-pre-line">{vendor.address}</p>
              <p className="text-[13.5px] text-slate-600">{vendor.city ? `${vendor.city}, ` : ''}{vendor.state} ({vendor.state_code}) {vendor.pincode || ''}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="erp-section-card">
              <div className="erp-section-header">Recent Vendor POs</div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {(vendor.vendorPos || []).length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">No purchase orders yet.</p>
                ) : (
                  vendor.vendorPos.map((po) => (
                    <div key={po.id} className="px-5 py-3 flex items-center justify-between text-sm hover:bg-[var(--bg-hover)] transition-colors">
                      <div>
                        <div className="font-medium text-slate-900 font-mono text-[13px]">{po.po_number}</div>
                        <div className="text-xs text-slate-500">{formatDate(po.po_date)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold tabular-nums">{formatCurrency(po.grand_total)}</div>
                        <StatusBadge status={po.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="erp-section-card">
              <div className="erp-section-header">Recent Purchase Invoices</div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {(vendor.invoices || []).length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">No purchase invoices yet.</p>
                ) : (
                  vendor.invoices.map((inv) => (
                    <div key={inv.id} className="px-5 py-3 flex items-center justify-between text-sm hover:bg-[var(--bg-hover)] transition-colors">
                      <div>
                        <div className="font-medium text-slate-900 font-mono text-[13px]">{inv.invoice_number}</div>
                        <div className="text-xs text-slate-500">{formatDate(inv.invoice_date)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold tabular-nums">{formatCurrency(inv.grand_total)}</div>
                        <StatusBadge status={inv.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
