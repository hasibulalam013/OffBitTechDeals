export const instant = false;

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';
import { Product, StoreListing, formatBDT } from '@/lib/types';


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
  const listings = [...(product.store_listings ?? [])].sort((a, b) => {
    const aPrice = a.current_price ?? Number.POSITIVE_INFINITY;
    const bPrice = b.current_price ?? Number.POSITIVE_INFINITY;
    return Number(aPrice) - Number(bPrice);
  });

  const bestPrice =
    listings.find((l) => l.stock_status === 'In Stock' && l.current_price != null)
      ?.current_price ?? null;

  const specEntries = Object.entries(product.specs ?? {});

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all deals
        </Link>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-200">{product.brand}</span>
            {product.categories?.name && (
              <>
                <span>•</span>
                <span>{product.categories.name}</span>
              </>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            {product.name}
          </h1>
          {product.description && (
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {product.description}
            </p>
          )}
          <div className="mt-5">
            <p className="text-xs text-zinc-400">Lowest In-Stock Price</p>
            <p className="text-3xl font-bold text-emerald-400">
              {formatBDT(bestPrice)}
            </p>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Store Price Comparison
          </h2>

          {listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-400">
              No store listings added for this product yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-5 py-3">Retailer</th>
                    <th className="px-5 py-3">Price</th>
                    <th className="px-5 py-3">Availability</th>
                    <th className="px-5 py-3 text-right">Official Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {listings.map((listing) => {
                    const isBest =
                      bestPrice != null &&
                      listing.stock_status === 'In Stock' &&
                      Number(listing.current_price) === Number(bestPrice);

                    return (
                      <tr key={listing.id} className="hover:bg-zinc-900/60">
                        <td className="px-5 py-4 font-medium text-white">
                          <div className="flex items-center gap-2">
                            <span>{listing.stores?.name ?? 'Store'}</span>
                            {listing.stores?.is_sponsored && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-400">
                                Sponsored
                              </span>
                            )}
                            {isBest && (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-400">
                                Best Price
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-white">
                          {formatBDT(listing.current_price)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${stockBadgeClass(
                              listing.stock_status
                            )}`}
                          >
                            {listing.stock_status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <a
                            href={listing.product_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-emerald-500 hover:text-emerald-400"
                          >
                            Visit Store
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {specEntries.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 text-lg font-semibold text-white">
              Specifications
            </h2>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40">
              <dl className="divide-y divide-zinc-800">
                {specEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 gap-1 px-5 py-3 text-sm sm:grid-cols-3"
                  >
                    <dt className="font-medium capitalize text-zinc-400">
                      {key.replaceAll('_', ' ')}
                    </dt>
                    <dd className="text-zinc-100 sm:col-span-2">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
