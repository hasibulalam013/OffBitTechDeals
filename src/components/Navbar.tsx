import Link from 'next/link';
import { Tag } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Category } from '@/lib/types';
import CategoryMenu from './CategoryMenu';

export default async function Navbar() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });

  const categories = (data as Category[] | null) ?? [];

  return (
    <header className="sticky top-0 z-50 w-full overflow-x-hidden border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:h-16 sm:flex-nowrap sm:py-0">
        <div className="flex shrink-0 items-center gap-2.5">
          <CategoryMenu categories={categories} />
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-bold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-zinc-950">
              <Tag className="h-4 w-4" />
            </span>
            <span className="text-base sm:text-lg">
              OffBit<span className="text-emerald-400">TechDeals</span>
            </span>
          </Link>
        </div>

        <nav className="flex w-full items-center justify-between gap-4 border-t border-zinc-800/80 pt-2 text-sm text-zinc-300 sm:w-auto sm:justify-end sm:gap-6 sm:border-t-0 sm:pt-0">
          <div className="flex items-center gap-5">
            <Link href="/" className="whitespace-nowrap transition hover:text-white">
              Deals
            </Link>
            <Link href="/#drops" className="whitespace-nowrap transition hover:text-white">
              Latest
            </Link>
          </div>
          <span className="whitespace-nowrap rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-400">
            BD Retailers
          </span>
        </nav>
      </div>
    </header>
  );
}
