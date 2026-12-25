'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import type { Category } from '@/lib/types';

export default function CategoryMenu({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const topCategories = categories
    .filter((c) => !c.parent_id)
    .sort((a, b) => a.sort_order - b.sort_order);

  const getChildren = (parentId: string) =>
    categories
      .filter((c) => c.parent_id === parentId)
      .sort((a, b) => a.sort_order - b.sort_order);

  const drawer =
    open && mounted
      ? createPortal(
          <div className="fixed inset-0 z-[100] flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Slide-out Drawer */}
            <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-zinc-800 bg-zinc-950 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-4">
                <span className="text-base font-semibold text-white">Categories</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close categories menu"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3">
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className="mb-2 block rounded-lg px-3 py-2 text-sm font-medium text-emerald-400 transition hover:bg-zinc-900"
                >
                  All Deals
                </Link>

                <div className="space-y-1">
                  {topCategories.map((cat) => {
                    const subs = getChildren(cat.id);
                    const isExpanded = expandedId === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className="rounded-lg border border-zinc-800/70 bg-zinc-900/40"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : cat.id)}
                          className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm font-medium text-zinc-100 transition hover:bg-zinc-900"
                        >
                          <span>{cat.name}</span>
                          {subs.length > 0 &&
                            (isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-zinc-500" />
                            ))}
                        </button>

                        {isExpanded && subs.length > 0 && (
                          <div className="space-y-0.5 border-t border-zinc-800/70 px-2 py-2">
                            <Link
                              href={`/?category=${cat.slug}`}
                              onClick={() => setOpen(false)}
                              className="block rounded-md px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-zinc-800"
                            >
                              All {cat.name}
                            </Link>
                            {subs.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/?category=${sub.slug}`}
                                onClick={() => setOpen(false)}
                                className="block rounded-md px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open categories menu"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-emerald-500/50 hover:text-white"
      >
        <Menu className="h-5 w-5" />
      </button>

      {drawer}
    </>
  );
}
