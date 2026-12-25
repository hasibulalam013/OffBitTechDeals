import { formatBDT } from '@/lib/types';

export interface PricePoint {
  recorded_date: string;
  price: number;
}

export default function PriceChart({ points }: { points: PricePoint[] }) {
  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-400">
        Not enough price history yet. The nightly 12:00 AM BST sync will populate this 30-day chart automatically.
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
  const padX = 24;
  const padY = 24;

  const coords = daily.map((d, i) => {
    const x =
      daily.length === 1
        ? width / 2
        : padX + (i / (daily.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((d.price - minPrice) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `${coords[0].x},${height - padY} ${polyline} ${coords[coords.length - 1].x},${height - padY}`;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span>
          30-Day Low: <strong className="text-emerald-400">{formatBDT(minPrice)}</strong>
        </span>
        <span>
          30-Day High: <strong className="text-zinc-200">{formatBDT(maxPrice)}</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-48 w-full overflow-visible"
        role="img"
        aria-label="30-day lowest price history chart"
      >
        <defs>
          <linearGradient id="priceFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#27272a"
          strokeWidth="1"
        />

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

        {coords.map((c) => (
          <circle key={c.day} cx={c.x} cy={c.y} r="3.5" fill="#10b981" />
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
        <span>{daily[0].day}</span>
        <span>{daily[daily.length - 1].day}</span>
      </div>
    </div>
  );
}
