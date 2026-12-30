'use client';

import React from 'react';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatDate } from '@/lib/format';
import { getPdfUrl, getAssetUrl } from '@/lib/api';
import { Printer, Download } from 'lucide-react';

export default function DocumentView({
  docTitle,
  docNumber,
  docDate,
  secondaryDateLabel,
  secondaryDate,
  status,
  partyLabel,
  party,
  billingAddress,
  shippingAddress,
  placeOfSupplyState,
  placeOfSupplyCode,
  taxType,
  items = [],
  totals,
  company = null,
  pdfEndpoint,
  extraActions = null,
}) {
  const partyName = party?.client_name || party?.company_name || '-';
  const primaryColor = company?.pdf_primary_color || '#0C1F33';
  const accentColor = company?.pdf_accent_color || '#1D4ED8';
  const logoSrc = company?.logo_url ? getAssetUrl(company.logo_url) : '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2.5">
          <StatusBadge status={status} />
          <span className="text-xs text-slate-500">
            {taxType === 'CGST_SGST' ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {extraActions}
          <button
            onClick={() => window.print()}
            className="erp-btn erp-btn-secondary"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <a
            href={getPdfUrl(pdfEndpoint)}
            target="_blank"
            rel="noopener noreferrer"
            className="erp-btn erp-btn-primary"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      <div className="erp-card print-document p-5 sm:p-6 space-y-5" style={{ borderTopWidth: '3px', borderTopColor: primaryColor }}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between gap-5 border-b border-[#E2E6EC] pb-5">
          <div className="flex items-start gap-4">
            {logoSrc && (
              <img
                src={logoSrc}
                alt={company?.company_name || 'Company Logo'}
                className="w-16 h-16 object-contain rounded-[6px] border border-[#E2E6EC] bg-white p-1 shrink-0"
              />
            )}
            <div className="space-y-1">
              {company?.company_name && (
                <h2 className="text-[17px] font-semibold tracking-[-0.015em]" style={{ color: primaryColor }}>
                  {company.company_name}
                </h2>
              )}
              {company?.registered_address && (
                <p className="text-xs text-slate-600 leading-relaxed max-w-md whitespace-pre-line">
                  {company.registered_address}
                  {company.city ? `, ${company.city}` : ''}
                  {company.pincode ? ` - ${company.pincode}` : ''}
                </p>
              )}
              {company?.state && (
                <p className="text-xs text-slate-600">
                  State: {company.state} ({company.state_code})
                </p>
              )}
              {(company?.gstin || company?.pan || company?.msme_number) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-700 font-mono pt-0.5">
                  {company.gstin && <span>GSTIN: {company.gstin}</span>}
                  {company.pan && <span>PAN: {company.pan}</span>}
                  {company.msme_number && <span>MSME: {company.msme_number}</span>}
                </div>
              )}
              {(company?.email || company?.phone || company?.website) && (
                <p className="text-xs text-slate-500">
                  {[company.email, company.phone, company.website].filter(Boolean).join('  |  ')}
                </p>
              )}
            </div>
          </div>

          <div className="sm:text-right print:text-right space-y-1 shrink-0">
            {docTitle && (
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: accentColor }}>
                {docTitle}
              </div>
            )}
            <div className="text-[19px] font-semibold tracking-[-0.015em] text-slate-900 font-mono">{docNumber}</div>
            <div className="text-[13px] text-slate-600 space-y-0.5 pt-1">
              <div>Date: <strong className="text-slate-900 font-medium">{formatDate(docDate)}</strong></div>
              {secondaryDate && (
                <div>{secondaryDateLabel}: <strong className="text-slate-900 font-medium">{formatDate(secondaryDate)}</strong></div>
              )}
              <div className="text-xs text-slate-500">
                Place of Supply: {placeOfSupplyState} ({placeOfSupplyCode})
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-6 pb-1">
          <div className="border-l-2 border-[#0C1F33] pl-3.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1">{partyLabel}</div>
            <div className="text-sm font-semibold text-slate-900">{partyName}</div>
            {party?.gst_number && <div className="text-xs font-mono text-slate-600 mt-0.5">GSTIN: {party.gst_number}</div>}
            <p className="text-[13px] text-slate-600 mt-1.5 whitespace-pre-line leading-relaxed">{billingAddress}</p>
          </div>
          <div className="border-l-2 border-[#D5DBE3] pl-3.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1">Shipping Address</div>
            <p className="text-[13px] text-slate-600 whitespace-pre-line leading-relaxed">{shippingAddress}</p>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E6EC] rounded-[6px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-default)] text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2">HSN/SAC</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Rate</th>
                <th className="px-3 py-2 text-right">Taxable</th>
                <th className="px-3 py-2 text-right">GST</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[13.5px]">
              {items.map((item, i) => (
                <tr key={item.id || i}>
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{item.item_name}</div>
                    {item.description && <div className="text-xs text-slate-500">{item.description}</div>}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{item.hsn_sac}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{Number(item.quantity)} {item.unit}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.rate)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.taxable_amount)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatCurrency(item.total_gst)} <span className="text-xs text-slate-400">({Number(item.gst_rate)}%)</span>
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-6 pt-2">
          <div className="md:col-span-7 print:col-span-7 space-y-3 text-sm">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Amount in Words</div>
              <div className="font-medium text-slate-800 mt-0.5">{totals.amount_in_words}</div>
            </div>
            {company?.pdf_show_bank_details && company?.bank_name && (
              <div className="bg-[var(--bg-subtle)] border border-[var(--border-default)] rounded-[var(--radius-md)] p-3 text-xs space-y-1">
                <div className="font-semibold uppercase tracking-wider text-slate-500">Bank Details</div>
                <div className="text-slate-700">
                  Bank: <span className="font-medium text-slate-900">{company.bank_name}</span>
                  {company.bank_branch ? ` (${company.bank_branch})` : ''}
                </div>
                <div className="text-slate-700">
                  A/C Name: <span className="font-medium text-slate-900">{company.bank_account_name || company.company_name}</span>
                </div>
                <div className="text-slate-700 font-mono">
                  A/C No: {company.bank_account_number || '-'}  |  IFSC: {company.bank_ifsc || '-'}
                </div>
              </div>
            )}
            {totals.notes && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Notes</div>
                <p className="text-slate-600 whitespace-pre-line mt-0.5">{totals.notes}</p>
              </div>
            )}
            {totals.terms_conditions && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Terms & Conditions</div>
                <p className="text-slate-600 whitespace-pre-line text-xs mt-0.5">{totals.terms_conditions}</p>
              </div>
            )}
          </div>

          <div className="md:col-span-5 print:col-span-5 erp-panel p-4 space-y-2 text-[13px] self-start">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(totals.subtotal)}</span>
            </div>
            {Number(totals.discount_total) > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span className="tabular-nums">- {formatCurrency(totals.discount_total)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Taxable Amount</span>
              <span className="tabular-nums">{formatCurrency(totals.taxable_amount)}</span>
            </div>
            {taxType === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between text-slate-600"><span>CGST</span><span className="tabular-nums">{formatCurrency(totals.cgst_total)}</span></div>
                <div className="flex justify-between text-slate-600"><span>SGST</span><span className="tabular-nums">{formatCurrency(totals.sgst_total)}</span></div>
              </>
            ) : (
              <div className="flex justify-between text-slate-600"><span>IGST</span><span className="tabular-nums">{formatCurrency(totals.igst_total)}</span></div>
            )}
            <div className="flex justify-between font-semibold text-[15px] text-[#0C1F33] border-t border-[#E2E6EC] pt-2.5">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatCurrency(totals.grand_total)}</span>
            </div>
            {totals.paid_amount !== undefined && (
              <>
                <div className="flex justify-between text-emerald-700"><span>Paid Amount</span><span className="tabular-nums">{formatCurrency(totals.paid_amount)}</span></div>
                <div className="flex justify-between font-semibold text-amber-700"><span>Balance Due</span><span className="tabular-nums">{formatCurrency(totals.balance_due)}</span></div>
              </>
            )}
          </div>
        </div>

        {(company?.pdf_show_signature || company?.pdf_footer_text) && (
          <div className="pt-4 border-t border-[#E2E6EC] space-y-4">
            {company?.pdf_show_signature && company?.company_name && (
              <div className="flex justify-end">
                <div className="text-right space-y-6">
                  <div className="text-xs font-semibold text-slate-800">For {company.company_name}</div>
                  <div className="text-xs text-slate-500 border-t border-slate-300 pt-1">Authorized Signatory</div>
                </div>
              </div>
            )}
            {company?.pdf_footer_text && (
              <div className="text-center text-xs text-slate-400">{company.pdf_footer_text}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
