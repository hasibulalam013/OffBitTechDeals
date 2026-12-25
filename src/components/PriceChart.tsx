'use client';

import { useState } from 'react';
import { formatBDT } from '@/lib/types';

export interface PricePoint {
  recorded_date: string;
  price: number;
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function PriceChart({ points }: { points: PricePoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-400">
        Not enough price history yet. Save a store listing or wait for the nightly 12:00 AM BST sync to start building this 30-day chart.
      </div>
    );
  }

  // Keep the lowest price recorded per day
  const byDay = new Map<string, number>();
  for (const pt of points) {
    const day = String(pt.recorded_date).slice(0, 10);
    const num = Number(pt.price);
    if (!Number.isFinite(num) || num <= 0) continue;
    const prev = byDay.get(day);
    if (prev == null || num < prev) byDay.set(day, num);
  }

  const daily = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, price]) => ({ day, price }));

  if (daily.length === 0) return null;

  const prices = daily.map((d) => d.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const range = Math.max(maxPrice - minPrice, 1);

  const width = 640;
  const height = 200;
  const padX = 20;
  const padTop = 24;
  const padBottom = 16;

  const coords = daily.map((d, i) => {
    const x =
      daily.length === 1
        ? width / 2
        : padX + (i / (daily.length - 1)) * (width - padX * 2);
    const y =
      maxPrice === minPrice
        ? height / 2
        : height - padBottom - ((d.price - minPrice) / range) * (height - padTop - padBottom);
    return { x, y, ...d };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `${coords[0].x},${height - padBottom} ${polyline} ${coords[coords.length - 1].x},${height - padBottom}`;

  // Pick up to 5 evenly spaced X-axis labels
  const tickIndices =
    daily.length <= 5
      ? daily.map((_, i) => i)
      : [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(t * (daily.length - 1)));
  const uniqueTickIndices = Array.from(new Set(tickIndices));

  const active = hoveredIdx != null ? coords[hoveredIdx] : null;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <div>
          {active ? (
            <span>
              <strong className="text-zinc-200">{formatShortDate(active.day)}:</strong>{' '}
              <strong className="text-emerald-400">{formatBDT(active.price)}</strong>
            </span>
          ) : (
            <span className="text-zinc-500">Hover over points to inspect daily prices</span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span>
            30-Day Low: <strong className="text-emerald-400">{formatBDT(minPrice)}</strong>
          </span>
          <span>
            30-Day High: <strong className="text-zinc-200">{formatBDT(maxPrice)}</strong>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-48 w-full overflow-visible"
        role="img"
        aria-label="30-day lowest price history chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="priceFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal gridlines */}
        {[0, 0.5, 1].map((t) => {
          const gy = padTop + t * (height - padTop - padBottom);
          return (
            <line
              key={t}
              x1={padX}
              y1={gy}
              x2={width - padX}
              y2={gy}
              stroke="#27272a"
              strokeWidth="1"
              strokeDasharray={t === 1 ? undefined : '4 4'}
            />
          );
        })}

        {daily.length > 1 && <polygon points={area} fill="url(#priceFill)" />}
        {daily.length > 1 && (
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}

        {/* Active vertical guide line */}
        {active && (
          <line
            x1={active.x}
            y1={padTop}
            x2={active.x}
            y2={height - padBottom}
            stroke="#10b981"
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {coords.map((c, i) => (
          <g key={c.day} onMouseEnter={() => setHoveredIdx(i)} className="cursor-pointer">
            {/* Invisible wider hit target for easy hovering */}
            <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={hoveredIdx === i ? '5.5' : '3.5'}
              fill="#10b981"
              stroke="#09090b"
              strokeWidth={hoveredIdx === i ? '2' : '0'}
            />
          </g>
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
        {uniqueTickIndices.map((idx) => (
          <span key={daily[idx].day}>{formatShortDate(daily[idx].day)}</span>
        ))}
      </div>
    </div>
  );
}
