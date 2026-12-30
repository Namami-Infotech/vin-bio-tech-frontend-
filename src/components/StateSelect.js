'use client';

import React, { useState, useRef, useEffect } from 'react';
import { INDIAN_STATES } from '@/lib/indianStates';
import { ChevronDown, Search } from 'lucide-react';

export default function StateSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState({});
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const selected = INDIAN_STATES.find((s) => s.code === String(value).padStart(2, '0'));

  const filtered = INDIAN_STATES.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.code.includes(q);
  });

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const menuHeight = 250;
    const openUpward = spaceBelow < menuHeight && rect.top > menuHeight;

    setMenuStyle({
      position: 'fixed',
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      ...(openUpward
        ? { bottom: `${window.innerHeight - rect.top + 4}px` }
        : { top: `${rect.bottom + 4}px` }),
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className="erp-input flex items-center justify-between text-left cursor-pointer"
      >
        <span className="truncate text-slate-900">
          {selected ? `${selected.code} - ${selected.name}` : 'Select State & GST Code'}
        </span>
        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{ ...menuStyle, boxShadow: 'var(--shadow-dropdown)' }}
          className="z-[70] bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-[var(--radius-md)] overflow-hidden"
        >
          <div className="px-2.5 py-2 border-b border-[var(--border-default)] flex items-center gap-2 bg-[var(--bg-subtle)]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search state or code (e.g. 27, Delhi)..."
              className="w-full text-xs bg-transparent focus:outline-none text-slate-800 placeholder:text-slate-400"
            />
          </div>
          <div className="max-h-52 overflow-y-auto divide-y divide-[var(--border-muted)]">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-xs text-slate-500 text-center">No matching state found</div>
            ) : (
              filtered.map((s) => (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => {
                    onChange(s.code);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full px-3 py-1.5 text-left text-[12.5px] transition-colors flex items-center justify-between cursor-pointer ${
                    s.code === selected?.code
                      ? 'bg-[var(--color-secondary-soft)] font-medium text-[var(--color-secondary)]'
                      : 'text-slate-700 hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span>{s.name}</span>
                  <span className="font-mono text-[11.5px] text-slate-500">{s.code}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
