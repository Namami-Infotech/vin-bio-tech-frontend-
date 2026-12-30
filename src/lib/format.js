export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function round2(val) {
  return Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;
}

export function computeLinePreview(item, taxType) {
  const qty = Number(item.quantity || 0);
  const rate = Number(item.rate || 0);
  const discPct = Number(item.discount_percent || 0);
  const gstRate = Number(item.gst_rate || 0);

  const gross = round2(qty * rate);
  const discountAmount = round2((gross * discPct) / 100);
  const taxable = round2(gross - discountAmount);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  if (taxType === 'CGST_SGST') {
    cgst = round2((taxable * (gstRate / 2)) / 100);
    sgst = round2((taxable * (gstRate / 2)) / 100);
  } else {
    igst = round2((taxable * gstRate) / 100);
  }
  const totalGst = round2(cgst + sgst + igst);
  const lineTotal = round2(taxable + totalGst);

  return {
    gross,
    discountAmount,
    taxable,
    cgst,
    sgst,
    igst,
    totalGst,
    lineTotal,
  };
}
