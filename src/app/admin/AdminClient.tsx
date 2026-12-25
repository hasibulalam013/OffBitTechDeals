'use client';

import { useState } from 'react';
import {
  addCategory,
  addProduct,
  addStoreListing,
  deleteCategory,
  deleteProduct,
  deleteStoreListing,
  importProductFromUrl,
  loginAdmin,
  logoutAdmin,
  updateAnnouncementCover,
  updateProduct,
} from './actions';
import type { ScrapedProduct } from '@/lib/scraper';
import { AnnouncementCover, Category, Product, Store } from '@/lib/types';

export interface AdminListingRow {
  id: string;
  current_price: number | null;
  stock_status: string;
  products: { name: string; brand: string } | null;
  stores: { name: string } | null;
}

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const res = await loginAdmin(formData);
    if (res?.error) setError(res.error);
  }

  return (
    <form
      action={handleSubmit}
      className="mx-auto mt-16 max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6"
    >
      <h1 className="text-xl font-bold text-white">Admin Sign In</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Enter the <code className="text-zinc-200">ADMIN_SECRET</code> from your environment.
      </p>

      <input
        type="password"
        name="password"
        required
        placeholder="Admin password"
        className="mt-4 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
      />

      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}

      <button
        type="submit"
        className="mt-4 w-full rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
      >
        Unlock Admin Panel
      </button>
    </form>
  );
}

export function AdminDashboard({
  banner,
  categories,
  products,
  stores,
  listings,
}: {
  banner: AnnouncementCover | null;
  categories: Category[];
  products: Product[];
  stores: Store[];
  listings: AdminListingRow[];
}) {
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [imported, setImported] = useState<ScrapedProduct | null>(null);
  const [importing, setImporting] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const matchedStoreId =
    stores.find((s) => s.slug === imported?.detected_store_slug)?.id ?? '';

  async function runAction(
    fn: (fd: FormData) => Promise<{ error?: string; success?: string }>,
    fd: FormData
  ) {
    setMessage(null);
    const res = await fn(fd);
    if (res.error) {
      setMessage({ type: 'err', text: res.error });
      return false;
    }
    if (res.success) setMessage({ type: 'ok', text: res.success });
    return true;
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500';
  const btnCls =
    'rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400';

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-sm text-zinc-400">
            {products.length} products · {categories.length} categories · {stores.length} stores · {listings.length} listings
          </p>
        </div>
        <form action={logoutAdmin}>
          <button
            type="submit"
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-500 hover:text-white"
          >
            Sign Out
          </button>
        </form>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Announcement Cover */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Announcement Cover</h2>
        <form
          action={async (fd) => { await runAction(updateAnnouncementCover, fd); }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <label className="flex items-center gap-2 text-sm text-zinc-300 sm:col-span-2">
            <input
              type="checkbox"
              name="active"
              defaultChecked={banner?.active ?? true}
              className="h-4 w-4 accent-emerald-500"
            />
            Show banner on homepage
          </label>
          <input
            name="badge"
            defaultValue={banner?.badge ?? 'LIVE'}
            placeholder="Badge (e.g. LIVE)"
            className={inputCls}
          />
          <input
            name="headline"
            defaultValue={banner?.headline ?? ''}
            placeholder="Headline"
            className={inputCls}
          />
          <input
            name="subtext"
            defaultValue={banner?.subtext ?? ''}
            placeholder="Subtext"
            className={`${inputCls} sm:col-span-2`}
          />
          <input
            name="ctaLabel"
            defaultValue={banner?.ctaLabel ?? 'Browse Deals'}
            placeholder="Button Label"
            className={inputCls}
          />
          <input
            name="ctaHref"
            defaultValue={banner?.ctaHref ?? '/#drops'}
            placeholder="Button Link"
            className={inputCls}
          />
          <div className="sm:col-span-2">
            <button type="submit" className={btnCls}>
              Save Announcement Banner
            </button>
          </div>
        </form>
      </section>

      {/* Quick Import from URL */}
      <section className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-6">
        <h2 className="text-lg font-semibold text-white">Quick Import from URL</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Paste a Star Tech, TechLand BD, or Ryans product link to auto-fill the forms below.
        </p>
        <form
          action={async (fd) => {
            setImporting(true);
            setMessage(null);
            const res = await importProductFromUrl(fd);
            setImporting(false);
            if (res.error) {
              setMessage({ type: 'err', text: res.error });
            } else if (res.data) {
              setImported(res.data);
              setMessage({
                type: 'ok',
                text: `Fetched "${res.data.name}". Review the pre-filled fields below and click Save.`,
              });
            }
          }}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            name="url"
            type="url"
            required
            placeholder="https://www.startech.com.bd/..."
            className={inputCls}
          />
          <button type="submit" disabled={importing} className={`${btnCls} whitespace-nowrap`}>
            {importing ? 'Fetching...' : 'Fetch Details'}
          </button>
        </form>
      </section>

      {/* Add Category */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Add Category</h2>
        <form
          action={async (fd) => { await runAction(addCategory, fd); }}
          className="grid gap-3 sm:grid-cols-3"
        >
          <input name="name" required placeholder="Name (e.g. Monitors)" className={inputCls} />
          <input name="slug" required placeholder="Slug (e.g. monitors)" className={inputCls} />
          <input name="sort_order" type="number" defaultValue={0} placeholder="Sort order" className={inputCls} />
          <div className="sm:col-span-3">
            <button type="submit" className={btnCls}>
              Add Category
            </button>
          </div>
        </form>
      </section>

      {/* Add Product */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Add Product</h2>
        <form
          key={imported?.product_url ?? 'product-form'}
          action={async (fd) => { await runAction(addProduct, fd); }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <input
            name="name"
            required
            defaultValue={imported?.name ?? ''}
            placeholder="Product name"
            className={inputCls}
          />
          <input
            name="slug"
            required
            defaultValue={imported?.slug ?? ''}
            placeholder="Slug (e.g. rtx-4060-ventus-2x)"
            className={inputCls}
          />
          <input
            name="brand"
            required
            defaultValue={imported?.brand ?? ''}
            placeholder="Brand (e.g. MSI)"
            className={inputCls}
          />
          <input
            name="image_url"
            type="url"
            defaultValue={imported?.image_url ?? ''}
            placeholder="Product image URL (auto-filled on import)"
            className={`${inputCls} sm:col-span-2`}
          />
          <select name="category_id" className={inputCls}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parent_id ? `↳ ${c.name}` : c.name}
              </option>
            ))}
          </select>
          <textarea
            name="description"
            rows={2}
            defaultValue={imported?.description ?? ''}
            placeholder="Short description (optional)"
            className={`${inputCls} sm:col-span-2`}
          />
          <textarea
            name="specs"
            rows={2}
            defaultValue={imported?.specs && Object.keys(imported.specs).length > 0 ? JSON.stringify(imported.specs, null, 2) : '{}'}
            placeholder='JSON specs, e.g. {"ram": "16GB", "storage": "512GB"}'
            className={`${inputCls} font-mono text-xs sm:col-span-2`}
          />
          <div className="sm:col-span-2">
            <button type="submit" className={btnCls}>
              Add Product
            </button>
          </div>
        </form>
      </section>

      {/* Add / Update Store Listing */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Add / Update Store Listing</h2>
        <form
          key={imported?.product_url ?? 'listing-form'}
          action={async (fd) => { await runAction(addStoreListing, fd); }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <select name="product_id" required className={inputCls}>
            <option value="">Select product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.brand} — {p.name}
              </option>
            ))}
          </select>
          <select name="store_id" required defaultValue={matchedStoreId} className={inputCls}>
            <option value="">Select store...</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            name="product_url"
            type="url"
            required
            defaultValue={imported?.product_url ?? ''}
            placeholder="Official retailer product URL"
            className={`${inputCls} sm:col-span-2`}
          />
          <input
            name="current_price"
            type="number"
            defaultValue={imported?.current_price ?? ''}
            placeholder="Price in BDT (e.g. 38500)"
            className={inputCls}
          />
          <select
            name="stock_status"
            defaultValue={imported?.stock_status ?? 'In Stock'}
            className={inputCls}
          >
            <option value="In Stock">In Stock</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Pre-Order">Pre-Order</option>
            <option value="Upcoming">Upcoming</option>
          </select>
          <div className="sm:col-span-2">
            <button type="submit" className={btnCls}>
              Save Store Listing
            </button>
          </div>
        </form>
      </section>

      {/* Manage & Delete */}
      <section className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Manage, Edit & Delete</h2>

        {/* Products */}
        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-400">Products</h3>
          <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-950/60">
            {products.map((p) => {
              const isEditing = editingProductId === p.id;
              return (
                <div key={p.id} className="px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-zinc-200">
                      {p.brand} — {p.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingProductId(isEditing ? null : p.id)}
                        className="rounded-md border border-emerald-500/40 px-2.5 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-500/10"
                      >
                        {isEditing ? 'Cancel' : 'Edit'}
                      </button>
                      <form action={async (fd) => { await runAction(deleteProduct, fd); }}>
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="rounded-md border border-rose-500/40 px-2.5 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                        >
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>

                  {isEditing && (
                    <form
                      action={async (fd) => {
                        const ok = await runAction(updateProduct, fd);
                        if (ok) setEditingProductId(null);
                      }}
                      className="mt-3 grid gap-2.5 border-t border-zinc-800 pt-3 sm:grid-cols-2"
                    >
                      <input type="hidden" name="id" value={p.id} />
                      <input
                        name="name"
                        required
                        defaultValue={p.name}
                        placeholder="Product name"
                        className={inputCls}
                      />
                      <input
                        name="slug"
                        required
                        defaultValue={p.slug}
                        placeholder="Slug"
                        className={inputCls}
                      />
                      <input
                        name="brand"
                        required
                        defaultValue={p.brand}
                        placeholder="Brand"
                        className={inputCls}
                      />
                      <input
                        name="image_url"
                        type="url"
                        defaultValue={p.image_url ?? ''}
                        placeholder="Product image URL"
                        className={`${inputCls} sm:col-span-2`}
                      />
                      <select
                        name="category_id"
                        defaultValue={p.category_id ?? ''}
                        className={inputCls}
                      >
                        <option value="">No category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.parent_id ? `↳ ${c.name}` : c.name}
                          </option>
                        ))}
                      </select>
                      <textarea
                        name="description"
                        rows={2}
                        defaultValue={p.description ?? ''}
                        placeholder="Description"
                        className={`${inputCls} sm:col-span-2`}
                      />
                      <textarea
                        name="specs"
                        rows={2}
                        defaultValue={JSON.stringify(p.specs ?? {}, null, 2)}
                        placeholder='JSON specs'
                        className={`${inputCls} font-mono text-xs sm:col-span-2`}
                      />
                      <div className="sm:col-span-2">
                        <button type="submit" className={btnCls}>
                          Save Changes
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
            {products.length === 0 && (
              <p className="px-4 py-3 text-xs text-zinc-500">No products yet.</p>
            )}
          </div>
        </div>

        {/* Categories */}
        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-400">Categories</h3>
          <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-950/60">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-zinc-200">
                  {c.parent_id ? `↳ ${c.name}` : c.name}{' '}
                  <span className="text-xs text-zinc-500">({c.slug})</span>
                </span>
                <form action={async (fd) => { await runAction(deleteCategory, fd); }}>
                  <input type="hidden" name="id" value={c.id} />
                  <button
                    type="submit"
                    className="rounded-md border border-rose-500/40 px-2.5 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                </form>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="px-4 py-3 text-xs text-zinc-500">No categories yet.</p>
            )}
          </div>
        </div>

        {/* Store Listings */}
        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-400">Store Listings</h3>
          <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-950/60">
            {listings.map((l) => (
              <div key={l.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-zinc-200">
                  {l.products?.brand} {l.products?.name ?? 'Unknown'}{' '}
                  <span className="text-xs text-zinc-500">
                    @ {l.stores?.name ?? 'Store'} ·{' '}
                    {l.current_price != null
                      ? `৳${Number(l.current_price).toLocaleString('en-BD')}`
                      : 'TBA'}{' '}
                    ({l.stock_status})
                  </span>
                </span>
                <form action={async (fd) => { await runAction(deleteStoreListing, fd); }}>
                  <input type="hidden" name="id" value={l.id} />
                  <button
                    type="submit"
                    className="rounded-md border border-rose-500/40 px-2.5 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                </form>
              </div>
            ))}
            {listings.length === 0 && (
              <p className="px-4 py-3 text-xs text-zinc-500">No store listings yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
