import React from 'react';
import { getRiskBand } from '../lib/riskEngine';

interface RiskGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  subtitle?: string;
  overrideColor?: string;
}

export function RiskGauge({
  score,
  size = 188,
  strokeWidth = 14,
  label,
  subtitle,
  overrideColor,
}: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const band = getRiskBand(clamped);
  const strokeColor = overrideColor ?? band.color;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Risk score ${clamped} out of 100, ${band.label} risk`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1), stroke 300ms ease',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span
            className="font-bold tracking-tight tabular-nums leading-none"
            style={{
              fontSize: size >= 170 ? '2.5rem' : '1.75rem',
              color: '#172554',
            }}
          >
            {clamped}
          </span>
          <span className="text-[11px] font-medium text-[#64748B] mt-1 tabular-nums">
            of 100
          </span>
          <span
            className="text-xs font-semibold mt-1.5"
            style={{ color: strokeColor }}
          >
            {label ?? `${band.label} risk`}
          </span>
        </div>
      </div>
      {subtitle && (
        <p className="text-xs text-[#64748B] mt-2 text-center max-w-[180px]">
          {subtitle}
        </p>
      )}
    </div>
  );
}
