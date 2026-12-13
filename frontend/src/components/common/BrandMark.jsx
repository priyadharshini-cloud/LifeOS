import React from 'react';

export default function BrandMark() {
  return (
    <svg
      aria-hidden="true"
      className="brand-mark-icon"
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      <path className="brand-mark-top" d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path className="brand-mark-lower" d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
    </svg>
  );
}
