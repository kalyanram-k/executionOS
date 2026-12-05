import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
  target?: number;
  unit?: string;
  color?: string;
}

export const SOFT_CHART_PALETTE = [
  'var(--chart-sage)',
  'var(--chart-mint)',
  'var(--chart-lavender)',
  'var(--chart-sand)',
  'var(--chart-mist)',
  'var(--chart-rose)',
];

interface SimpleBarChartProps {
  data: BarDatum[];
  maxVal?: number;
  height?: number;
  accentColor?: string;
  multiColor?: boolean;
  unit?: string;
}

export const SimpleBarChart: React.FC<SimpleBarChartProps> = ({
  data,
  maxVal,
  height = 152,
  accentColor = 'var(--chart-sage)',
  multiColor = false,
  unit = '',
}) => {
  const computedMax = Math.max(
    maxVal || 0,
    ...data.map((d) => Math.max(d.value, d.target || 0)),
    1
  );

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-2 sm:gap-3" style={{ height }}>
        {data.map((item, idx) => {
          const pct = item.value === 0 ? 4 : Math.max(8, Math.round((item.value / computedMax) * 100));
          const targetPct = item.target
            ? Math.min(100, Math.round((item.target / computedMax) * 100))
            : null;
          const barFill =
            item.color ||
            (multiColor
              ? SOFT_CHART_PALETTE[idx % SOFT_CHART_PALETTE.length]
              : accentColor);

          return (
            <div
              key={`${item.label}-${idx}`}
              className="flex-1 flex flex-col items-center h-full justify-end min-w-0 group"
            >
              <span className="text-[11px] font-medium tabular-nums text-[var(--ex-ink-secondary)] mb-1.5 truncate">
                {item.value}
                {item.unit ?? unit}
              </span>
              <div className="relative w-full max-w-[30px] flex-1 flex items-end bg-[var(--ex-surface-subtle)]/85 rounded-xl overflow-hidden">
                {targetPct !== null && (
                  <div
                    className="absolute left-0 right-0 border-t border-dashed border-[var(--ex-ink-muted)]/55 z-10 pointer-events-none"
                    style={{ bottom: `${targetPct}%` }}
                  />
                )}
                <div
                  className="w-full rounded-xl transition-all duration-300 group-hover:brightness-95"
                  style={{ height: `${pct}%`, backgroundColor: barFill }}
                />
              </div>
              <span className="mt-2 text-[11px] text-[var(--ex-ink-muted)] truncate max-w-full">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface LineDatum {
  label: string;
  value: number;
}

interface TrendLineChartProps {
  data: LineDatum[];
  unit?: string;
  height?: number;
  strokeColor?: string;
}

export const TrendLineChart: React.FC<TrendLineChartProps> = ({
  data,
  unit = '',
  height = 154,
  strokeColor = 'var(--chart-mist)',
}) => {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-[var(--ex-ink-muted)]"
        style={{ height }}
      >
        No data points recorded yet
      </div>
    );
  }

  const width = 420;
  const padX = 26;
  const padY = 24;
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - ((d.value - min) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${points[0].x},${height - padY} ${polyline} ${points[points.length - 1].x},${height - padY}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
        role="img"
        aria-label="Trend line chart"
      >
        <line
          x1={padX}
          y1={padY}
          x2={width - padX}
          y2={padY}
          stroke="var(--ex-border)"
          strokeDasharray="3 4"
        />
        <line
          x1={padX}
          y1={(height) / 2}
          x2={width - padX}
          y2={(height) / 2}
          stroke="var(--ex-border)"
          strokeDasharray="3 4"
          opacity={0.65}
        />
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="var(--ex-border)"
        />
        {points.length > 1 && (
          <>
            <polygon points={area} fill={strokeColor} opacity={0.14} />
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyline}
            />
          </>
        )}
        {points.map((pt, i) => (
          <g key={`${pt.label}-${i}`}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="4.2"
              fill="var(--ex-surface)"
              stroke={strokeColor}
              strokeWidth="2.2"
            />
            <text
              x={pt.x}
              y={pt.y - 10}
              textAnchor="middle"
              fill="var(--ex-ink-secondary)"
              fontSize="10"
              className="tabular-nums"
            >
              {pt.value}
              {unit}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between px-2 mt-1">
        {data.map((d, idx) => (
          <span key={`${d.label}-${idx}`} className="text-[11px] text-[var(--ex-ink-muted)]">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
};

interface RingProgressProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  strokeColor?: string;
  label: string;
  sublabel?: string;
}

export const RingProgress: React.FC<RingProgressProps> = ({
  value,
  max,
  size = 112,
  strokeWidth = 7,
  strokeColor = 'var(--chart-sage)',
  label,
  sublabel,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circumference - ratio * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ex-surface-subtle)"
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
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-heading text-lg font-semibold tabular-nums text-[var(--ex-ink)] leading-none">
          {label}
        </span>
        {sublabel && (
          <span className="text-[11px] text-[var(--ex-ink-secondary)] mt-1">{sublabel}</span>
        )}
      </div>
    </div>
  );
};
