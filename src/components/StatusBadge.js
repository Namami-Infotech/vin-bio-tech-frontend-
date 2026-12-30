import React from 'react';

const STYLES = {
  paid: { wrap: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80', dot: 'bg-emerald-600' },
  confirmed: { wrap: 'bg-blue-50/80 text-blue-800 border-blue-200/80', dot: 'bg-blue-600' },
  issued: { wrap: 'bg-blue-50/80 text-blue-800 border-blue-200/80', dot: 'bg-blue-600' },
  invoiced: { wrap: 'bg-sky-50/80 text-sky-800 border-sky-200/80', dot: 'bg-sky-600' },
  received: { wrap: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80', dot: 'bg-emerald-600' },
  partially_paid: { wrap: 'bg-amber-50/80 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
  unpaid: { wrap: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
  draft: { wrap: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  overdue: { wrap: 'bg-red-50/80 text-red-800 border-red-200/80', dot: 'bg-red-600' },
  cancelled: { wrap: 'bg-red-50/80 text-red-700 border-red-200/80', dot: 'bg-red-500' },
  active: { wrap: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80', dot: 'bg-emerald-600' },
  inactive: { wrap: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const cfg = STYLES[key] || { wrap: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
  const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[11.5px] font-medium border whitespace-nowrap ${cfg.wrap}`}>
      <span className={`w-1.5 h-1.5 rounded-[2px] ${cfg.dot}`} />
      {label || 'Unknown'}
    </span>
  );
}
