'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { scrapeProductUrl, type ScrapedProduct } from '@/lib/scraper';

const ADMIN_COOKIE = 'offbit_admin_session';

export async function loginAdmin(formData: FormData) {
  const password = String(formData.get('password') ?? '');
  const secret = process.env.ADMIN_SECRET;

  if (!secret || password !== secret) {
    return { error: 'Invalid admin password.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, secret, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
  });

  revalidatePath('/admin');
  return { success: true };
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
  revalidatePath('/admin');
}

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token || token !== process.env.ADMIN_SECRET) {
    throw new Error('Unauthorized');
  }
}

export async function updateAnnouncementCover(formData: FormData) {
  await requireAdmin();

  const value = {
    active: formData.get('active') === 'on',
    badge: String(formData.get('badge') ?? '').trim(),
    headline: String(formData.get('headline') ?? '').trim(),
    subtext: String(formData.get('subtext') ?? '').trim(),
    ctaLabel: String(formData.get('ctaLabel') ?? '').trim(),
    ctaHref: String(formData.get('ctaHref') ?? '').trim(),
  };

  const { error } = await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'announcement_cover', value }, { onConflict: 'key' });

  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: 'Announcement cover updated.' };
}

export async function addCategory(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '')
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, '-');
  const sortOrder = Number(formData.get('sort_order') ?? 0);

  if (!name || !slug) return { error: 'Name and slug are required.' };

  const { error } = await supabaseAdmin.from('categories').insert({
    name,
    slug,
    sort_order: Number.isNaN(sortOrder) ? 0 : sortOrder,
  });

  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: `Category "${name}" added.` };
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Category ID is required.' };

  const { error } = await supabaseAdmin.from('categories').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: 'Category deleted.' };
}

export async function addProduct(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '')
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, '-');
  const brand = String(formData.get('brand') ?? '').trim();
  const categoryId = String(formData.get('category_id') ?? '').trim() || null;
  const description = String(formData.get('description') ?? '').trim() || null;
  const imageUrl = String(formData.get('image_url') ?? '').trim() || null;
  const rawSpecs = String(formData.get('specs') ?? '{}').trim();

  if (!name || !slug || !brand) {
    return { error: 'Name, slug, and brand are required.' };
  }

  let specs: Record<string, unknown> = {};
  try {
    specs = rawSpecs ? JSON.parse(rawSpecs) : {};
  } catch {
    return { error: 'Specs must be valid JSON (e.g. {"vram": "8GB"}).' };
  }

  const { error } = await supabaseAdmin.from('products').insert({
    name,
    slug,
    brand,
    category_id: categoryId,
    description,
    image_url: imageUrl,
    specs,
  });

  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: `Product "${name}" added.` };
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Product ID is required.' };

  const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: 'Product deleted.' };
}

export async function addStoreListing(formData: FormData) {
  await requireAdmin();

  const productId = String(formData.get('product_id') ?? '').trim();
  const storeId = String(formData.get('store_id') ?? '').trim();
  const productUrl = String(formData.get('product_url') ?? '').trim();
  const priceStr = String(formData.get('current_price') ?? '').trim();
  const stockStatus = String(formData.get('stock_status') ?? 'In Stock');

  if (!productId || !storeId || !productUrl) {
    return { error: 'Product, store, and URL are required.' };
  }

  const currentPrice = priceStr ? Number(priceStr) : null;

  const { error } = await supabaseAdmin.from('store_listings').upsert(
    {
      product_id: productId,
      store_id: storeId,
      product_url: productUrl,
      current_price: Number.isNaN(currentPrice as number) ? null : currentPrice,
      stock_status: stockStatus,
      last_synced_at: new Date().toISOString(),
    },
    { onConflict: 'product_id,store_id' }
  );

  if (error) return { error: error.message };

  if (currentPrice != null && Number.isFinite(Number(currentPrice)) && Number(currentPrice) > 0) {
    const today = new Date().toISOString().slice(0, 10);
    await supabaseAdmin
      .from('price_history')
      .upsert(
        {
          product_id: productId,
          store_id: storeId,
          price: Number(currentPrice),
          recorded_date: today,
        },
        { onConflict: 'product_id,store_id,recorded_date' }
      );
  }

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: 'Store listing saved.' };
}

export async function deleteStoreListing(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Listing ID is required.' };

  const { error } = await supabaseAdmin.from('store_listings').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: 'Store listing deleted.' };
}

export async function importProductFromUrl(
  formData: FormData
): Promise<{ error?: string; data?: ScrapedProduct }> {
  await requireAdmin();

  const url = String(formData.get('url') ?? '').trim();
  if (!url) return { error: 'Please paste a product URL first.' };

  try {
    const data = await scrapeProductUrl(url);
    return { data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to fetch product details.' };
  }
}

export async function updateProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '')
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, '-');
  const brand = String(formData.get('brand') ?? '').trim();
  const categoryId = String(formData.get('category_id') ?? '').trim() || null;
  const description = String(formData.get('description') ?? '').trim() || null;
  const imageUrl = String(formData.get('image_url') ?? '').trim() || null;
  const rawSpecs = String(formData.get('specs') ?? '{}').trim();

  if (!id || !name || !slug || !brand) {
    return { error: 'ID, name, slug, and brand are required.' };
  }

  let specs: Record<string, unknown> = {};
  try {
    specs = rawSpecs ? JSON.parse(rawSpecs) : {};
  } catch {
    return { error: 'Specs must be valid JSON (e.g. {"ram": "16GB"}). ' };
  }

  const { error } = await supabaseAdmin
    .from('products')
    .update({
      name,
      slug,
      brand,
      category_id: categoryId,
      description,
      image_url: imageUrl,
      specs,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) return { error: error.message };

  revalidatePath('/');
  revalidatePath(`/products/${slug}`);
  revalidatePath('/admin');
  return { success: `Product "${name}" updated.` };
}
