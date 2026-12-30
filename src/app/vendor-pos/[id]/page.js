'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DocumentView from '@/components/DocumentView';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { ArrowLeft, Pencil, FilePlus2 } from 'lucide-react';

export default function ViewVendorPoPage() {
  const { id } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [po, setPo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/vendor-pos/${id}`)
      .then((res) => setPo(res.data))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  const convertToInvoice = async () => {
    if (!confirm(`Convert PO ${po.po_number} to a Purchase Invoice?`)) return;
    try {
      const res = await apiFetch(`/invoices/from-vendor-po/${po.id}`, { method: 'POST', body: JSON.stringify({}) });
      addToast(`Purchase Invoice ${res.data.invoice_number} created`);
      router.push(`/purchase-invoices/${res.data.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <AppShell
      title={po ? `Vendor PO: ${po.po_number}` : 'Vendor PO'}
      actions={
        <Link href="/vendor-pos" className="erp-btn erp-btn-secondary no-print">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      }
    >
      {loading ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">Loading PO...</div>
      ) : !po ? (
        <div className="erp-card p-8 text-center text-sm text-slate-500">PO not found.</div>
      ) : (
        <DocumentView
          docTitle="VENDOR PURCHASE ORDER"
          docNumber={po.po_number}
          docDate={po.po_date}
          secondaryDateLabel="Expected Delivery"
          secondaryDate={po.expected_delivery_date}
          status={po.status}
          partyLabel="Vendor / Supplier"
          party={po.vendor}
          billingAddress={po.billing_address}
          shippingAddress={po.shipping_address}
          placeOfSupplyState={po.place_of_supply_state}
          placeOfSupplyCode={po.place_of_supply_code}
          taxType={po.tax_type}
          items={po.items}
          totals={po}
          company={po.company}
          pdfEndpoint={`/vendor-pos/${po.id}/pdf`}
          extraActions={
            <>
              <Link href={`/vendor-pos/${po.id}/edit`} className="erp-btn erp-btn-secondary">
                <Pencil className="w-4 h-4" />
                <span>Edit</span>
              </Link>
              {po.status !== 'invoiced' && po.status !== 'cancelled' && (
                <button onClick={convertToInvoice} className="erp-btn erp-btn-primary">
                  <FilePlus2 className="w-4 h-4" />
                  <span>Convert to Purchase Invoice</span>
                </button>
              )}
            </>
          }
        />
      )}
    </AppShell>
  );
}
