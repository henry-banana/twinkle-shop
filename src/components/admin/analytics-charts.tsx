"use client";

import { useId } from "react";

/* ─── Conversion Funnel ─── */
type FunnelStep = { label: string; value: number; sub?: string };

export function ConversionFunnel({ steps }: { steps: FunnelStep[] }) {
  const id = useId();
  const max = steps[0]?.value || 1;
  const W = 480;
  const H = steps.length * 72 + 16;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      aria-label="Phễu chuyển đổi"
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d96b8c" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#984761" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${id}-track`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f9e4ea" />
          <stop offset="100%" stopColor="#fce8ef" />
        </linearGradient>
      </defs>

      {steps.map((step, i) => {
        const pct = step.value / max;
        const trackW = W - 32;
        const barW = Math.max(trackW * pct, 4);
        const y = i * 72 + 8;

        const convRate =
          i > 0 && steps[i - 1].value > 0
            ? Math.round((step.value / steps[i - 1].value) * 100)
            : null;

        return (
          <g key={step.label}>
            {/* Track */}
            <rect
              x={16}
              y={y + 28}
              width={trackW}
              height={20}
              rx={10}
              fill={`url(#${id}-track)`}
            />
            {/* Bar */}
            <rect
              x={16}
              y={y + 28}
              width={barW}
              height={20}
              rx={10}
              fill={`url(#${id}-g)`}
            />
            {/* Step number circle */}
            <circle cx={30} cy={y + 14} r={12} fill="#984761" />
            <text
              x={30}
              y={y + 19}
              textAnchor="middle"
              fontSize={11}
              fontWeight="700"
              fill="white"
            >
              {i + 1}
            </text>
            {/* Label */}
            <text
              x={50}
              y={y + 19}
              fontSize={12}
              fontWeight="600"
              fill="#3f3234"
            >
              {step.label}
            </text>
            {/* Value */}
            <text
              x={W - 16}
              y={y + 19}
              textAnchor="end"
              fontSize={13}
              fontWeight="700"
              fill="#984761"
            >
              {step.value.toLocaleString("vi-VN")}
            </text>
            {/* Conversion rate */}
            {convRate !== null && (
              <text
                x={W / 2}
                y={y + 10}
                textAnchor="middle"
                fontSize={10}
                fill="#b06080"
              >
                ↓ {convRate}% từ bước trước
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ─── Horizontal Bar Chart ─── */
type BarRow = { label: string; value: number };

export function HorizontalBarChart({
  rows,
  color = "#d96b8c",
}: {
  rows: BarRow[];
  color?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ol className="space-y-3">
      {rows.map((row, i) => (
        <li key={row.label} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3">
          <span className="text-center text-xs font-bold text-stone-400">
            {i + 1}
          </span>
          <div className="space-y-1">
            <p className="truncate text-sm font-medium text-stone-800">
              {row.label}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-pink-100">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${(row.value / max) * 100}%`,
                  background: `linear-gradient(90deg, ${color}cc, ${color})`,
                }}
              />
            </div>
          </div>
          <span className="text-sm font-bold" style={{ color }}>
            {row.value.toLocaleString("vi-VN")}
          </span>
        </li>
      ))}
      {rows.length === 0 && (
        <li className="py-4 text-center text-sm text-stone-400">
          Chưa có dữ liệu trong khoảng thời gian này.
        </li>
      )}
    </ol>
  );
}

/* ─── Donut Metric ─── */
export function DonutMetric({
  value,
  total,
  label,
  color = "#984761",
}: {
  value: number;
  total: number;
  label: string;
  color?: string;
}) {
  const id = useId();
  const pct = total > 0 ? value / total : 0;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  const gap = circ - dash;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={96} height={96} viewBox="0 0 96 96" aria-hidden>
        <defs>
          <linearGradient id={`${id}-d`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d96b8c" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle
          cx={48}
          cy={48}
          r={r}
          fill="none"
          stroke="#f9e4ea"
          strokeWidth={12}
        />
        {/* Fill */}
        <circle
          cx={48}
          cy={48}
          r={r}
          fill="none"
          stroke={`url(#${id}-d)`}
          strokeWidth={12}
          strokeDasharray={`${dash} ${gap}`}
          strokeLinecap="round"
          transform="rotate(-90 48 48)"
        />
        <text
          x={48}
          y={53}
          textAnchor="middle"
          fontSize={15}
          fontWeight="700"
          fill={color}
        >
          {Math.round(pct * 100)}%
        </text>
      </svg>
      <p className="text-center text-xs font-semibold text-stone-500">{label}</p>
    </div>
  );
}
