export interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  sort_order: number;
}

export interface Store {
  id: string;
  name: string;
  slug: string;
  website_url: string;
  logo_url: string | null;
  is_active: boolean;
  is_sponsored: boolean;
}

export interface StoreListing {
  id: string;
  product_id: string;
  store_id: string;
  product_url: string;
  current_price: number | null;
  stock_status: 'In Stock' | 'Out of Stock' | 'Pre-Order' | 'Upcoming';
  needs_review: boolean;
  last_synced_at: string | null;
  stores?: Store;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category_id: string | null;
  description: string | null;
  image_url: string | null;
  specs: Record<string, string | number | boolean>;
  categories?: Category | null;
  store_listings?: StoreListing[];
}

export interface AnnouncementCover {
  active: boolean;
  badge: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
  ctaHref: string;
}

export function formatBDT(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return 'TBA';
  return `৳${Number(amount).toLocaleString('en-BD')}`;
}
