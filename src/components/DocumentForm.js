'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '@/lib/api';
import { INDIAN_STATES } from '@/lib/indianStates';
import StateSelect from '@/components/StateSelect';
import FieldError from '@/components/FieldError';
import { computeLinePreview, formatCurrency, round2 } from '@/lib/format';
import {
  firstError,
  inputErrorClass,
  sanitizeDecimal,
  validateLength,
  validateNumberRange,
  visibleFieldError,
} from '@/lib/validation';
import { useToast } from '@/components/ToastContext';
import { Plus, Trash2, Save } from 'lucide-react';

const EMPTY_LINE = {
  item_id: '',
  item_name: '',
  description: '',
  hsn_sac: '',
  quantity: '1',
  unit: 'NOS',
  rate: '0',
  discount_percent: '0',
  gst_rate: '18',
};

export default function DocumentForm({
  mode, // 'client_po' | 'vendor_po' | 'sales_invoice' | 'purchase_invoice'
  initialData = null,
  onSubmit,
  saving = false,
}) {
  const { addToast } = useToast();
  const isClientParty = mode === 'client_po' || mode === 'sales_invoice';
  const isInvoice = mode === 'sales_invoice' || mode === 'purchase_invoice';

  const [parties, setParties] = useState([]);
  const [catalogItems, setCatalogItems] = useState([]);
  const [taxRates, setTaxRates] = useState([]);
  const [companyStateCode, setCompanyStateCode] = useState('27');

  const today = new Date().toISOString().slice(0, 10);
  const defaultDue = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);

  const [partyId, setPartyId] = useState(
    initialData ? String(isClientParty ? initialData.client_id : initialData.vendor_id) : ''
  );
  const [docDate, setDocDate] = useState(
    initialData ? (isInvoice ? initialData.invoice_date : initialData.po_date) : today
  );
  const [secondaryDate, setSecondaryDate] = useState(
    initialData
      ? isInvoice
        ? initialData.due_date
        : initialData.expected_delivery_date || ''
      : isInvoice
      ? defaultDue
      : ''
  );
  const [vendorInvoiceNo, setVendorInvoiceNo] = useState(initialData?.vendor_invoice_number || '');
  const [billingAddress, setBillingAddress] = useState(initialData?.billing_address || '');
  const [shippingAddress, setShippingAddress] = useState(initialData?.shipping_address || '');
  const [sameAsBilling, setSameAsBilling] = useState(
    Boolean(
      initialData?.billing_address &&
        initialData?.billing_address === initialData?.shipping_address
    )
  );
  const [placeState, setPlaceState] = useState(initialData?.place_of_supply_state || 'Maharashtra');
  const [placeCode, setPlaceCode] = useState(initialData?.place_of_supply_code || '27');
  const [taxType, setTaxType] = useState(initialData?.tax_type || 'IGST');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [terms, setTerms] = useState(initialData?.terms_conditions || '');
  const [submitted, setSubmitted] = useState(false);
  const [lines, setLines] = useState(
    initialData?.items?.length
      ? initialData.items.map((i) => ({
          item_id: i.item_id ? String(i.item_id) : '',
          item_name: i.item_name,
          description: i.description || '',
          hsn_sac: i.hsn_sac,
          quantity: String(i.quantity),
          unit: i.unit,
          rate: String(i.rate),
          discount_percent: String(i.discount_percent || '0'),
          gst_rate: String(Number(i.gst_rate)),
        }))
      : [{ ...EMPTY_LINE }]
  );

  useEffect(() => {
    Promise.all([
      apiFetch(isClientParty ? '/clients?limit=200&active=true' : '/vendors?limit=200&active=true'),
      apiFetch('/items?limit=200&active=true'),
      apiFetch('/tax-rates'),
      apiFetch('/settings/company'),
    ])
      .then(([partyRes, itemRes, taxRes, compRes]) => {
        setParties(partyRes.data || []);
        setCatalogItems(itemRes.data || []);
        setTaxRates(taxRes.data || []);
        const comp = compRes.data?.settings;
        if (comp?.state_code) setCompanyStateCode(comp.state_code);
        if (!initialData) {
          setTerms(isInvoice ? comp?.invoice_terms || '' : comp?.po_terms || '');
        }
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [isClientParty, isInvoice, initialData, addToast]);

  const handlePartySelect = (id) => {
    setPartyId(id);
    const p = parties.find((x) => String(x.id) === String(id));
    if (!p) return;
    const billing = isClientParty ? p.billing_address : p.address;
    const shipping = isClientParty ? p.shipping_address : p.address;
    setBillingAddress(billing);
    setShippingAddress(sameAsBilling ? billing : shipping);
    setPlaceState(p.state);
    setPlaceCode(p.state_code);
    setTaxType(String(p.state_code).padStart(2, '0') === String(companyStateCode).padStart(2, '0') ? 'IGST' : 'CGST_SGST');
  };

  const hasBillingAddress = Boolean(billingAddress.trim());

  const handleBillingAddressChange = (value) => {
    setBillingAddress(value);
    if (!value.trim() && sameAsBilling) {
      setSameAsBilling(false);
      setShippingAddress('');
    } else if (sameAsBilling) {
      setShippingAddress(value);
    }
  };

  const handleSameAsBillingChange = (checked) => {
    if (checked && !billingAddress.trim()) return;
    setSameAsBilling(checked);
    if (checked) {
      setShippingAddress(billingAddress);
    } else {
      setShippingAddress('');
    }
  };

  const handlePlaceChange = (code) => {
    const found = INDIAN_STATES.find((s) => s.code === code);
    setPlaceCode(code);
    if (found) setPlaceState(found.name);
    setTaxType(String(code).padStart(2, '0') === String(companyStateCode).padStart(2, '0') ? 'IGST' : 'CGST_SGST');
  };

  const handleCatalogPick = (idx, itemId) => {
    const item = catalogItems.find((x) => String(x.id) === String(itemId));
    setLines((prev) =>
      prev.map((row, rIdx) => {
        if (rIdx !== idx) return row;
        if (!item) return { ...row, item_id: '' };
        return {
          ...row,
          item_id: String(item.id),
          item_name: item.name,
          description: item.description || '',
          hsn_sac: item.hsn_sac,
          unit: item.unit,
          rate: String(isClientParty ? item.sale_price : item.purchase_price),
          gst_rate: String(Number(item.gst_rate)),
        };
      })
    );
  };

  const updateLine = (idx, field, val) => {
    setLines((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const hasEmptyLineField = useMemo(
    () =>
      lines.some(
        (l) =>
          !String(l.item_name || '').trim() ||
          !String(l.hsn_sac || '').trim() ||
          !String(l.quantity ?? '').trim() ||
          !String(l.unit || '').trim() ||
          !String(l.rate ?? '').trim()
      ),
    [lines]
  );

  const addLine = () => {
    if (hasEmptyLineField) return;
    setLines((prev) => [...prev, { ...EMPTY_LINE }]);
  };
  const removeLine = (idx) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const summary = useMemo(() => {
    let subtotal = 0;
    let discountTotal = 0;
    let taxableTotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;
    let grandTotal = 0;

    const computed = lines.map((l) => {
      const c = computeLinePreview(l, taxType);
      subtotal = round2(subtotal + c.gross);
      discountTotal = round2(discountTotal + c.discountAmount);
      taxableTotal = round2(taxableTotal + c.taxable);
      cgstTotal = round2(cgstTotal + c.cgst);
      sgstTotal = round2(sgstTotal + c.sgst);
      igstTotal = round2(igstTotal + c.igst);
      grandTotal = round2(grandTotal + c.lineTotal);
      return c;
    });

    return {
      computed,
      subtotal,
      discountTotal,
      taxableTotal,
      cgstTotal,
      sgstTotal,
      igstTotal,
      totalGst: round2(cgstTotal + sgstTotal + igstTotal),
      grandTotal,
    };
  }, [lines, taxType]);

  const rawHeaderErrors = {
    partyId: !partyId ? `Please select a ${isClientParty ? 'Client' : 'Vendor'}` : null,
    docDate: !docDate ? `${isInvoice ? 'Invoice' : 'PO'} date is required` : null,
    secondaryDate:
      isInvoice && !secondaryDate
        ? 'Due date is required'
        : isInvoice && secondaryDate && secondaryDate < docDate
        ? 'Due date cannot be earlier than invoice date'
        : !isInvoice && secondaryDate && secondaryDate < docDate
        ? 'Expected delivery date cannot be earlier than PO date'
        : null,
    vendorInvoiceNo:
      mode === 'purchase_invoice'
        ? validateLength(vendorInvoiceNo, 'Vendor invoice ref no.', { max: 80 })
        : null,
    billingAddress: validateLength(billingAddress, 'Billing address', { required: true, min: 3, max: 500 }),
    shippingAddress: validateLength(shippingAddress, 'Shipping address', { required: true, min: 3, max: 500 }),
  };

  const headerErrors = {
    partyId: visibleFieldError(rawHeaderErrors.partyId, partyId, submitted),
    docDate: visibleFieldError(rawHeaderErrors.docDate, docDate, submitted),
    secondaryDate: visibleFieldError(rawHeaderErrors.secondaryDate, secondaryDate, submitted),
    vendorInvoiceNo: visibleFieldError(rawHeaderErrors.vendorInvoiceNo, vendorInvoiceNo, submitted),
    billingAddress: visibleFieldError(rawHeaderErrors.billingAddress, billingAddress, submitted),
    shippingAddress: visibleFieldError(rawHeaderErrors.shippingAddress, shippingAddress, submitted),
  };

  const rawLineErrors = lines.map((l, i) => {
    const rowNum = i + 1;
    return {
      item_name: validateLength(l.item_name, `Item #${rowNum} name`, { required: true, min: 1, max: 180 }),
      hsn_sac: validateLength(l.hsn_sac, `Item #${rowNum} HSN/SAC`, { required: true, min: 1, max: 20 }),
      quantity: validateNumberRange(l.quantity, `Item #${rowNum} quantity`, { required: true, min: 0, strictMin: true }),
      unit: validateLength(l.unit, `Item #${rowNum} unit`, { required: true, min: 1, max: 30 }),
      rate: validateNumberRange(l.rate, `Item #${rowNum} rate`, { required: true, min: 0 }),
      discount_percent: validateNumberRange(l.discount_percent, `Item #${rowNum} discount`, { min: 0, max: 100 }),
      gst_rate: validateNumberRange(l.gst_rate, `Item #${rowNum} GST rate`, { required: true, min: 0, max: 100 }),
    };
  });

  const lineErrors = rawLineErrors.map((errObj, i) =>
    Object.fromEntries(
      Object.entries(errObj).map(([k, err]) => [k, visibleFieldError(err, lines[i][k], submitted)])
    )
  );

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    const headerError = firstError(...Object.values(rawHeaderErrors));
    if (headerError) {
      addToast(headerError, 'error');
      return;
    }

    for (let i = 0; i < rawLineErrors.length; i += 1) {
      const lineError = firstError(...Object.values(rawLineErrors[i]));
      if (lineError) {
        addToast(lineError, 'error');
        return;
      }
    }

    const payload = {
      ...(isClientParty ? { client_id: Number(partyId) } : { vendor_id: Number(partyId) }),
      ...(isInvoice
        ? {
            invoice_type: mode === 'sales_invoice' ? 'sales' : 'purchase',
            invoice_date: docDate,
            due_date: secondaryDate,
            vendor_invoice_number: vendorInvoiceNo || null,
          }
        : {
            po_date: docDate,
            expected_delivery_date: secondaryDate || null,
          }),
      billing_address: billingAddress,
      shipping_address: shippingAddress,
      place_of_supply_state: placeState,
      place_of_supply_code: placeCode,
      tax_type: taxType,
      notes,
      terms_conditions: terms,
      items: lines.map((l) => ({
        item_id: l.item_id ? Number(l.item_id) : null,
        item_name: l.item_name,
        description: l.description || null,
        hsn_sac: l.hsn_sac,
        quantity: Number(l.quantity),
        unit: l.unit,
        rate: Number(l.rate),
        discount_percent: Number(l.discount_percent || 0),
        gst_rate: Number(l.gst_rate),
      })),
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-5">
      {/* Header & Party */}
      <div className="erp-card p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="erp-label">
              {isClientParty ? 'Select Client *' : 'Select Vendor *'}
            </label>
            <select
              required
              value={partyId}
              onChange={(e) => handlePartySelect(e.target.value)}
              className={`erp-input ${inputErrorClass(headerErrors.partyId)}`}
            >
              <option value="">-- Choose {isClientParty ? 'Client' : 'Vendor'} --</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {isClientParty ? p.client_name : p.company_name} ({p.state_code})
                </option>
              ))}
            </select>
            <FieldError error={headerErrors.partyId} />
          </div>

          <div>
            <label className="erp-label">
              {isInvoice ? 'Invoice Date *' : 'PO Date *'}
            </label>
            <input
              type="date"
              required
              value={docDate}
              onChange={(e) => setDocDate(e.target.value)}
              className={`erp-input ${inputErrorClass(headerErrors.docDate)}`}
            />
            <FieldError error={headerErrors.docDate} />
          </div>

          <div>
            <label className="erp-label">
              {isInvoice ? 'Due Date *' : 'Expected Delivery Date'}
            </label>
            <input
              type="date"
              required={isInvoice}
              value={secondaryDate}
              onChange={(e) => setSecondaryDate(e.target.value)}
              className={`erp-input ${inputErrorClass(headerErrors.secondaryDate)}`}
            />
            <FieldError error={headerErrors.secondaryDate} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="erp-label">Place of Supply (State) *</label>
            <StateSelect value={placeCode} onChange={handlePlaceChange} />
          </div>

          {mode === 'purchase_invoice' && (
            <div>
              <label className="erp-label">Vendor Invoice Ref No.</label>
              <input
                maxLength={80}
                value={vendorInvoiceNo}
                onChange={(e) => setVendorInvoiceNo(e.target.value)}
                placeholder="Supplier bill number"
                className={`erp-input ${inputErrorClass(headerErrors.vendorInvoiceNo)}`}
              />
              <FieldError error={headerErrors.vendorInvoiceNo} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="erp-label">Billing Address *</label>
            <textarea
              required
              rows={2}
              value={billingAddress}
              onChange={(e) => handleBillingAddressChange(e.target.value)}
              className={`erp-input ${inputErrorClass(headerErrors.billingAddress)}`}
            />
            <FieldError error={headerErrors.billingAddress} />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="erp-label !mb-0">Shipping Address *</label>
              <label
                title={hasBillingAddress ? '' : 'Enter billing address first'}
                className={`inline-flex items-center gap-1.5 text-xs text-slate-600 select-none ${
                  hasBillingAddress ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                }`}
              >
                <input
                  type="checkbox"
                  checked={sameAsBilling}
                  disabled={!hasBillingAddress}
                  onChange={(e) => handleSameAsBillingChange(e.target.checked)}
                  className="rounded border-slate-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)] disabled:cursor-not-allowed"
                />
                <span>Same as Billing Address</span>
              </label>
            </div>
            <textarea
              required
              rows={2}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              readOnly={sameAsBilling}
              className={`${
                sameAsBilling
                  ? 'erp-input bg-slate-50 text-slate-600 cursor-not-allowed'
                  : 'erp-input'
              } ${inputErrorClass(headerErrors.shippingAddress)}`}
            />
            <FieldError error={headerErrors.shippingAddress} />
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="erp-section-card">
        <div className="erp-section-header flex items-center justify-between">
          <span>Line Items &amp; GST Calculation</span>
          <button
            type="button"
            onClick={addLine}
            disabled={hasEmptyLineField}
            title={hasEmptyLineField ? 'Fill all required item fields first' : 'Add More'}
            className="erp-btn erp-btn-secondary text-xs min-h-[28px] px-2.5 py-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add More</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                {isInvoice && <th className="px-3 py-2.5 w-44">Catalog Item</th>}
                <th className="px-3 py-2.5">Item Name *</th>
                <th className="px-3 py-2.5 w-24">HSN/SAC *</th>
                <th className="px-3 py-2.5 w-20">Qty *</th>
                <th className="px-3 py-2.5 w-20">Unit</th>
                <th className="px-3 py-2.5 w-28">Rate (₹) *</th>
                <th className="px-3 py-2.5 w-20">Disc %</th>
                <th className="px-3 py-2.5 w-24">GST %</th>
                {taxType === 'IGST' ? (
                  <th className="px-3 py-2.5 w-28 text-right">IGST</th>
                ) : (
                  <>
                    <th className="px-3 py-2.5 w-24 text-right">CGST (50%)</th>
                    <th className="px-3 py-2.5 w-24 text-right">SGST (50%)</th>
                  </>
                )}
                <th className="px-3 py-2.5 w-28 text-right">Total (₹)</th>
                <th className="px-3 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {lines.map((line, idx) => (
                <tr key={idx} className="align-top">
                  {isInvoice && (
                    <td className="p-2.5">
                      <select
                        value={line.item_id}
                        onChange={(e) => handleCatalogPick(idx, e.target.value)}
                        className="erp-input-sm bg-white"
                      >
                        <option value="">Custom item...</option>
                        {catalogItems.map((ci) => (
                          <option key={ci.id} value={ci.id}>
                            {ci.sku} - {ci.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  )}
                  <td className="p-2.5">
                    <input
                      required
                      maxLength={180}
                      placeholder="Item name"
                      value={line.item_name}
                      onChange={(e) => updateLine(idx, 'item_name', e.target.value)}
                      className={`erp-input-sm ${inputErrorClass(lineErrors[idx]?.item_name)}`}
                    />
                    <FieldError error={lineErrors[idx]?.item_name} />
                  </td>
                  <td className="p-2.5">
                    <input
                      required
                      maxLength={20}
                      value={line.hsn_sac}
                      onChange={(e) => updateLine(idx, 'hsn_sac', e.target.value)}
                      className={`erp-input-sm font-mono ${inputErrorClass(lineErrors[idx]?.hsn_sac)}`}
                    />
                    <FieldError error={lineErrors[idx]?.hsn_sac} />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={line.quantity}
                      onChange={(e) => updateLine(idx, 'quantity', sanitizeDecimal(e.target.value, 3))}
                      className={`erp-input-sm text-right tabular-nums ${inputErrorClass(lineErrors[idx]?.quantity)}`}
                    />
                    <FieldError error={lineErrors[idx]?.quantity} />
                  </td>
                  <td className="p-2.5">
                    <input
                      required
                      maxLength={30}
                      value={line.unit}
                      onChange={(e) => updateLine(idx, 'unit', e.target.value)}
                      className={`erp-input-sm ${inputErrorClass(lineErrors[idx]?.unit)}`}
                    />
                    <FieldError error={lineErrors[idx]?.unit} />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={line.rate}
                      onChange={(e) => updateLine(idx, 'rate', sanitizeDecimal(e.target.value, 2))}
                      className={`erp-input-sm text-right tabular-nums ${inputErrorClass(lineErrors[idx]?.rate)}`}
                    />
                    <FieldError error={lineErrors[idx]?.rate} />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      maxLength={6}
                      value={line.discount_percent}
                      onChange={(e) => updateLine(idx, 'discount_percent', sanitizeDecimal(e.target.value, 2))}
                      className={`erp-input-sm text-right tabular-nums ${inputErrorClass(lineErrors[idx]?.discount_percent)}`}
                    />
                    <FieldError error={lineErrors[idx]?.discount_percent} />
                  </td>
                  <td className="p-2.5">
                    <select
                      value={line.gst_rate}
                      onChange={(e) => updateLine(idx, 'gst_rate', e.target.value)}
                      className="erp-input-sm bg-white"
                    >
                      {taxRates.length > 0 ? (
                        taxRates.map((tr) => (
                          <option key={tr.id} value={Number(tr.rate)}>
                            {Number(tr.rate)}%
                          </option>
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
                  </td>
                  {taxType === 'IGST' ? (
                    <td className="p-2.5 text-right text-xs text-slate-700 tabular-nums pt-3.5">
                      <div>{formatCurrency(summary.computed[idx]?.igst || 0)}</div>
                      <div className="text-[10px] text-slate-400">{Number(line.gst_rate || 0)}%</div>
                    </td>
                  ) : (
                    <>
                      <td className="p-2.5 text-right text-xs text-slate-700 tabular-nums pt-3.5">
                        <div>{formatCurrency(summary.computed[idx]?.cgst || 0)}</div>
                        <div className="text-[10px] text-slate-400">{Number(line.gst_rate || 0) / 2}%</div>
                      </td>
                      <td className="p-2.5 text-right text-xs text-slate-700 tabular-nums pt-3.5">
                        <div>{formatCurrency(summary.computed[idx]?.sgst || 0)}</div>
                        <div className="text-[10px] text-slate-400">{Number(line.gst_rate || 0) / 2}%</div>
                      </td>
                    </>
                  )}
                  <td className="p-2.5 text-right text-xs font-semibold text-slate-900 tabular-nums pt-4">
                    {formatCurrency(summary.computed[idx]?.lineTotal || 0)}
                  </td>
                  <td className="p-2.5 pt-3">
                    <button
                      type="button"
                      disabled={lines.length <= 1}
                      onClick={() => removeLine(idx)}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 border-t border-[#EEF1F5] bg-[#F8F9FB]">
          <button
            type="button"
            onClick={addLine}
            disabled={hasEmptyLineField}
            title={hasEmptyLineField ? 'Fill all required item fields first' : 'Add more item row'}
            className="erp-btn erp-btn-secondary text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Line Item</span>
          </button>
        </div>
      </div>

      {/* Notes + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 erp-card p-5 space-y-3.5">
          <div>
            <label className="erp-label">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional delivery instructions or remarks..."
              className="erp-input"
            />
          </div>
          <div>
            <label className="erp-label">Terms &amp; Conditions</label>
            <textarea
              rows={3}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="erp-input"
            />
          </div>
        </div>

        <div className="lg:col-span-5 erp-panel p-5 space-y-2.5">
          <h3 className="text-[13px] font-semibold text-slate-900 border-b border-[#E2E6EC] pb-2">Tax &amp; Total Summary</h3>
          <div className="flex justify-between text-sm text-slate-600">
            <span>Subtotal</span>
            <span className="tabular-nums font-medium text-slate-900">{formatCurrency(summary.subtotal)}</span>
          </div>
          {summary.discountTotal > 0 && (
            <div className="flex justify-between text-sm text-slate-600">
              <span>Discount</span>
              <span className="tabular-nums text-red-600">- {formatCurrency(summary.discountTotal)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm text-slate-600">
            <span>Taxable Amount</span>
            <span className="tabular-nums font-medium text-slate-900">{formatCurrency(summary.taxableTotal)}</span>
          </div>
          {taxType === 'CGST_SGST' ? (
            <>
              <div className="flex justify-between text-sm text-slate-600">
                <span>CGST</span>
                <span className="tabular-nums">{formatCurrency(summary.cgstTotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>SGST</span>
                <span className="tabular-nums">{formatCurrency(summary.sgstTotal)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-sm text-slate-600">
              <span>IGST</span>
              <span className="tabular-nums">{formatCurrency(summary.igstTotal)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-semibold text-slate-800 pt-2 border-t border-slate-100">
            <span>Total GST</span>
            <span className="tabular-nums">{formatCurrency(summary.totalGst)}</span>
          </div>
          <div className="flex justify-between text-[15px] font-semibold text-[var(--color-primary)] bg-white px-3 py-2.5 rounded-[5px] border border-[var(--border-default)]">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatCurrency(summary.grandTotal)}</span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="erp-btn erp-btn-primary w-full mt-2 py-2.5"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : initialData ? 'Update Document' : 'Save Document'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
