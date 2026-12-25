import Link from 'next/link';
import { ArrowRight, ExternalLink, Search } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';
import { AnnouncementCover, Category, Product, formatBDT } from '@/lib/types';

export const instant = false;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category: activeCategory, q: searchQuery } = await searchParams;
  const supabase = await createClient();

  const [{ data: setting }, { data: categories }, { data: products }] =
    await Promise.all([
      supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'announcement_cover')
        .maybeSingle(),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase
        .from('products')
        .select(`
          *,
          categories ( id, name, slug, parent_id, sort_order ),
          store_listings (
            id,
            product_id,
            store_id,
            product_url,
            current_price,
            stock_status,
            last_synced_at,
            stores ( id, name, slug, website_url, is_active, is_sponsored )
          )
        `)
        .order('updated_at', { ascending: false }),
    ]);

  const banner = (setting?.value as AnnouncementCover | undefined) ?? null;
  const categoryList = (categories as Category[] | null) ?? [];
  const topCategories = categoryList.filter((cat) => !cat.parent_id);
  const allProducts = (products as Product[] | null) ?? [];

  // Match the selected category AND any of its subcategories
  const activeCatObj = activeCategory
    ? categoryList.find((c) => c.slug === activeCategory)
    : undefined;
  const allowedCategoryIds = activeCatObj
    ? new Set([
        activeCatObj.id,
        ...categoryList
          .filter((c) => c.parent_id === activeCatObj.id)
          .map((c) => c.id),
      ])
    : null;

  const filteredProducts = allProducts.filter((product) => {
    const matchesCategory =
      !activeCategory ||
      product.categories?.slug === activeCategory ||
      (allowedCategoryIds != null &&
        product.category_id != null &&
        allowedCategoryIds.has(product.category_id));
    const matchesSearch =
      !searchQuery ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.brand.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {banner?.active && (
          <section className="mb-8 overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/60 via-zinc-900 to-zinc-950 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl">
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {banner.badge}
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {banner.headline}
                </h1>
                <p className="mt-2 text-sm text-zinc-300 sm:text-base">
                  {banner.subtext}
                </p>
              </div>
              {banner.ctaLabel && banner.ctaHref && (
                <Link
                  href={banner.ctaHref}
                  className="inline-flex w-fit items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  {banner.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </section>
        )}

        <section id="drops" className="mb-8 space-y-4">
          <form method="GET" action="/" className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            {activeCategory && (
              <input type="hidden" name="category" value={activeCategory} />
            )}
            <input
              type="text"
              name="q"
              defaultValue={searchQuery ?? ''}
              placeholder="Search GPUs, monitors, laptops, brands..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500"
            />
          </form>

          {topCategories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Link
                href="/"
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  !activeCategory
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                All Categories
              </Link>
              {topCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/?category=${cat.slug}`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    activeCategory === cat.slug
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </section>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-12 text-center">
            <p className="text-lg font-medium text-white">No products found yet</p>
            <p className="mt-2 text-sm text-zinc-400">
              Add your first products and store listings in Supabase (or via the Admin Panel) to see live comparisons here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const validPrices = (product.store_listings ?? [])
                .filter((l) => l.current_price != null && l.stock_status === 'In Stock')
                .map((l) => Number(l.current_price));
              const lowestPrice =
                validPrices.length > 0 ? Math.min(...validPrices) : null;
              const storeCount = product.store_listings?.length ?? 0;

              return (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-emerald-500/50 hover:bg-zinc-900"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{product.brand}</span>
                      {product.categories?.name && (
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-zinc-300">
                          {product.categories.name}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 line-clamp-2 text-base font-semibold text-white group-hover:text-emerald-400">
                      {product.name}
                    </h2>
                  </div>

                  <div className="mt-6 flex items-end justify-between border-t border-zinc-800 pt-4">
                    <div>
                      <p className="text-xs text-zinc-400">Lowest In-Stock</p>
                      <p className="text-xl font-bold text-emerald-400">
                        {formatBDT(lowestPrice)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-400 group-hover:text-white">
                      {storeCount} {storeCount === 1 ? 'store' : 'stores'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
