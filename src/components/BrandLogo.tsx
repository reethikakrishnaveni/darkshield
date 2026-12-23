import React from 'react';

export function BrandLogo({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="#172554" />
        <path
          d="M18 7L27 11V17.4C27 23.08 23.16 28.27 18 29.5C12.84 28.27 9 23.08 9 17.4V11L18 7Z"
          fill="#2563EB"
          fillOpacity="0.26"
          stroke="#60A5FA"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M18 11.2L23.5 13.6V17.6C23.5 21.1 21.15 24.3 18 25.1C14.85 24.3 12.5 21.1 12.5 17.6V13.6L18 11.2Z"
          fill="#0D9488"
        />
        <path
          d="M15.4 18.1L17.2 19.9L20.9 16.2"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-[#172554] whitespace-nowrap shrink-0">
          DarkShield <span className="text-[#2563EB]">AI</span>
        </span>
      )}
    </div>
  );
}
