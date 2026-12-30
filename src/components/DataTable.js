'use client';

import React from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';

export default function DataTable({
  columns,
  data,
  loading,
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  pagination,
  onPageChange,
  emptyMessage = 'No records found.',
  filters = null,
}) {
  return (
    <div className="erp-card overflow-hidden">
      {(onSearchChange || filters) && (
        <div className="px-4 py-2.5 border-b border-[var(--border-default)] flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between bg-[var(--bg-subtle)]">
          {onSearchChange && (
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="erp-input pl-9"
              />
            </div>
          )}
          {filters && <div className="flex items-center gap-2 flex-wrap">{filters}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)]">
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={`px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={rIdx}>
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5">
                      <div className={`h-3 bg-slate-100 rounded-[4px] animate-pulse ${cIdx === 0 ? 'w-20' : cIdx === columns.length - 1 ? 'w-16 ml-auto' : 'w-2/3'}`} />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <p className="text-[13.5px] font-medium text-slate-600">{emptyMessage}</p>
                  <p className="text-xs text-slate-400 mt-1">Try adjusting your search or filter criteria.</p>
                </td>
              </tr>
            ) : (
              data.map((row, rIdx) => (
                <tr key={row.id || rIdx} className="hover:bg-[var(--bg-hover)] transition-colors">
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className={`px-3.5 py-2.5 text-[13.5px] text-slate-700 ${col.cellClassName || ''}`}>
                      {col.render ? col.render(row) : row[col.accessor]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="px-4 py-2 border-t border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-subtle)] text-xs text-slate-600">
          <span>
            Page <strong className="text-slate-900 font-medium">{pagination.page}</strong> of{' '}
            <strong className="text-slate-900 font-medium">{pagination.totalPages}</strong> &middot; {pagination.total} records
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="p-1.5 rounded-[5px] border border-[var(--border-default)] bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="p-1.5 rounded-[5px] border border-[var(--border-default)] bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
