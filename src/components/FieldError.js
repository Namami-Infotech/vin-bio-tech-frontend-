'use client';

export default function FieldError({ error }) {
  if (!error) return null;
  return <p className="text-[11px] text-red-600 mt-1">{error}</p>;
}
