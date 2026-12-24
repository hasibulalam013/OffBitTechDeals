import Link from 'next/link';
import { Tag } from 'lucide-react';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-zinc-950">
            <Tag className="h-4 w-4" />
          </span>
          <span className="text-lg">
            OffBit<span className="text-emerald-400">TechDeals</span>
          </span>
        </Link>

        <nav className="flex items-center gap-6 text-sm text-zinc-300">
          <Link href="/" className="transition hover:text-white">
            Deals
          </Link>
          <Link href="/#drops" className="transition hover:text-white">
            Latest
          </Link>
          <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-400">
            BD Retailers
          </span>
        </nav>
      </div>
    </header>
  );
}
