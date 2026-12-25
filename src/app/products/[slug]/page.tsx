import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, ImageOff } from 'lucide-react';
import Navbar from '@/components/Navbar';
import PriceChart, { type PricePoint } from '@/components/PriceChart';
import { createClient } from '@/lib/supabase/server';
import { Product, StoreListing, formatBDT } from '@/lib/types';

export const instant = false;

function stockBadgeClass(status: StoreListing['stock_status']) {
  switch (status) {
    case 'In Stock':
      return 'bg-emerald-500/15 text-emerald-400';
    case 'Pre-Order':
      return 'bg-amber-500/15 text-amber-400';
    case 'Upcoming':
      return 'bg-sky-500/15 text-sky-400';
    default:
      return 'bg-zinc-800 text-zinc-400';
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data } = await supabase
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
    .eq('slug', slug)
    .maybeSingle();

  if (!data) notFound();

  const product = data as Product;

  // Fetch last 30 days of price history for this product
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const { data: historyData } = await supabase
    .from('price_history')
    .select('recorded_date, price')
    .eq('product_id', product.id)
    .gte('recorded_date', thirtyDaysAgo.toISOString().slice(0, 10))
    .order('recorded_date', { ascending: true });

  const pricePoints = (historyData as PricePoint[] | null) ?? [];

  const listings = [...(product.store_listings ?? [])].sort((a, b) => {
    const aPrice = a.current_price ?? Number.POSITIVE_INFINITY;
    const bPrice = b.current_price ?? Number.POSITIVE_INFINITY;
    return Number(aPrice) - Number(bPrice);
  });

  const bestListing =
    listings.find((l) => l.stock_status === 'In Stock' && l.current_price != null) ??
    null;
  const bestPrice = bestListing?.current_price ?? null;

  const specEntries = Object.entries(product.specs ?? {});
  const miniHighlights = specEntries.slice(0, 4);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all deals
        </Link>

        {/* Top 3 Equal-Height Boxes */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Box 1: Product Picture */}
          <div className="flex h-72 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 lg:col-span-3 lg:h-80">
            {product.image_url ? (
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-white p-3">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/60 text-zinc-500">
                <ImageOff className="h-7 w-7" />
                <span className="text-xs">No image added</span>
              </div>
            )}
          </div>

          {/* Box 2: Product Name, Mini Details & Best Price */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-4 lg:h-80">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="font-semibold text-zinc-200">{product.brand}</span>
                {product.categories?.name && (
                  <>
                    <span>•</span>
                    <span>{product.categories.name}</span>
                  </>
                )}
              </div>

              <h1 className="mt-2 line-clamp-2 text-xl font-bold text-white sm:text-2xl">
                {product.name}
              </h1>

              {miniHighlights.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-zinc-300">
                  {miniHighlights.map(([key, value]) => (
                    <li key={key} className="truncate">
                      <span className="text-zinc-500">• </span>
                      <span className="text-zinc-400">
                        {key.replaceAll('_', ' ')}:
                      </span>{' '}
                      {String(value)}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-zinc-800 pt-4">
              <div>
                <p className="text-xs text-zinc-400">Lowest In-Stock Price</p>
                <p className="text-3xl font-bold text-emerald-400">
                  {formatBDT(bestPrice)}
                </p>
              </div>
              {bestListing && (
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${stockBadgeClass(
                    bestListing.stock_status
                  )}`}
                >
                  {bestListing.stock_status}
                </span>
              )}
            </div>
          </div>

          {/* Box 3: Scrollable Store Price Comparison */}
          <div className="flex max-h-72 flex-col rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-5 lg:h-80 lg:max-h-80">
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Store Price Comparison
              </h2>
              <span className="text-xs text-zinc-500">
                {listings.length} {listings.length === 1 ? 'store' : 'stores'}
              </span>
            </div>

            {listings.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-950/40 p-4 text-center text-xs text-zinc-400">
                No store listings added for this product yet.
              </div>
            ) : (
              <div className="flex-1 divide-y divide-zinc-800/80 overflow-y-auto pr-1">
                {listings.map((listing) => {
                  const isBest =
                    bestPrice != null &&
                    listing.stock_status === 'In Stock' &&
                    Number(listing.current_price) === Number(bestPrice);

                  return (
                    <div
                      key={listing.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-white">
                            {listing.stores?.name ?? 'Store'}
                          </span>
                          {isBest && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-400">
                              Best Price
                            </span>
                          )}
                          {listing.stores?.is_sponsored && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-400">
                              Ad
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-0.5 inline-block text-[11px] font-medium ${
                            listing.stock_status === 'In Stock'
                              ? 'text-emerald-400'
                              : listing.stock_status === 'Pre-Order'
                                ? 'text-amber-400'
                                : listing.stock_status === 'Upcoming'
                                  ? 'text-sky-400'
                                  : 'text-zinc-500'
                          }`}
                        >
                          {listing.stock_status}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-sm font-semibold text-white">
                          {formatBDT(listing.current_price)}
                        </span>
                        <a
                          href={listing.product_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-emerald-500 hover:text-emerald-400"
                        >
                          Visit
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Box 4: 30-Day Price History Graph */}
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-white">
            30-Day Price History
          </h2>
          <PriceChart points={pricePoints} />
        </section>

        {/* Box 5: Full Description & Specifications */}
        {(product.description || specEntries.length > 0) && (
          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="text-lg font-semibold text-white">
              Full Description & Specifications
            </h2>

            {product.description && (
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                {product.description}
              </p>
            )}

            {specEntries.length > 0 && (
              <dl className="mt-5 divide-y divide-zinc-800 border-t border-zinc-800">
                {specEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 gap-1 py-3 text-sm sm:grid-cols-3"
                  >
                    <dt className="font-medium capitalize text-zinc-400">
                      {key.replaceAll('_', ' ')}
                    </dt>
                    <dd className="text-zinc-100 sm:col-span-2">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
