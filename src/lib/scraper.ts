import * as cheerio from 'cheerio';

export interface ScrapedProduct {
  name: string;
  slug: string;
  brand: string;
  description: string;
  image_url: string;
  current_price: number | null;
  stock_status: 'In Stock' | 'Out of Stock' | 'Pre-Order' | 'Upcoming';
  product_url: string;
  detected_store_slug: string | null;
}

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

function detectStoreSlug(url: string): string | null {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('startech.com.bd')) return 'star-tech';
    if (host.includes('techlandbd.com')) return 'techland-bd';
    if (host.includes('ryans.com') || host.includes('ryanscomputers.com')) return 'ryans-computers';
    return null;
  } catch {
    return null;
  }
}

function parsePrice(raw: string | number | null | undefined): number | null {
  if (raw == null) return null;
  const cleaned = String(raw).replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const num = Math.round(Number(cleaned));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function normalizeStock(raw: string): ScrapedProduct['stock_status'] {
  const s = raw.toLowerCase();
  if (s.includes('outofstock') || s.includes('out of stock') || s.includes('sold out')) {
    return 'Out of Stock';
  }
  if (s.includes('preorder') || s.includes('pre-order') || s.includes('pre order')) {
    return 'Pre-Order';
  }
  if (s.includes('upcoming') || s.includes('coming soon')) {
    return 'Upcoming';
  }
  return 'In Stock';
}

export async function scrapeProductUrl(url: string): Promise<ScrapedProduct> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Please enter a valid URL starting with https://');
  }

  const res = await fetch(parsed.toString(), {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Could not fetch page (HTTP ${res.status}). Some stores may block automated requests.`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  let name = '';
  let brand = '';
  let description = '';
  let image_url = '';
  let current_price: number | null = null;
  let stock_status: ScrapedProduct['stock_status'] = 'In Stock';

  // 1. Try JSON-LD structured data first (cleanest source)
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).contents().text());
      const items = Array.isArray(json)
        ? json
        : Array.isArray(json['@graph'])
          ? json['@graph']
          : [json];

      for (const item of items) {
        if (!item || item['@type'] !== 'Product') continue;
        if (!name && item.name) name = String(item.name).trim();
        if (!description && item.description) description = String(item.description).trim();
        if (!brand && item.brand) {
          brand = typeof item.brand === 'string' ? item.brand : item.brand.name ?? '';
        }
        if (!image_url && item.image) {
          image_url = Array.isArray(item.image) ? String(item.image[0]) : String(item.image);
        }

        const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
        if (offer) {
          if (current_price == null) current_price = parsePrice(offer.price ?? offer.lowPrice);
          if (offer.availability) stock_status = normalizeStock(String(offer.availability));
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });

  // 2. Fallback to Open Graph / meta / common retailer selectors
  if (!name) {
    name =
      $('meta[property="og:title"]').attr('content')?.trim() ||
      $('h1').first().text().trim() ||
      $('title').text().trim();
  }
  if (!description) {
    description =
      $('meta[property="og:description"]').attr('content')?.trim() ||
      $('meta[name="description"]').attr('content')?.trim() ||
      '';
  }
  if (!image_url) {
    image_url = $('meta[property="og:image"]').attr('content')?.trim() || '';
  }
  // Star Tech specific: grab the Cash Discount Price and ignore crossed-out old prices / EMI
  if (current_price == null && parsed.hostname.includes("startech.com.bd")) {
    const candidates = [
      ".p-wrap .price",
      "td.product-price",
      ".product-info-data.product-price",
      ".product-price-options .p-opt.active .price",
      ".product-price-options .p-opt:first-child .price",
      "label.p-wrap",
    ];
    for (const sel of candidates) {
      const el = $(sel).first().clone();
      if (!el.length) continue;
      el.find("del, s, .price-old, .old-price").remove();
      const text = el.find("ins").first().text().trim() || el.text().trim();
      if (/month|emi/i.test(text)) continue;
      const parsedVal = parsePrice(text);
      if (parsedVal != null) {
        current_price = parsedVal;
        break;
      }
    }
  }

  if (current_price == null) {
    const priceText =
      $('.product-price, .price-new, .special-price, .new-price, [itemprop="price"]').first().text() ||
      $('meta[property="product:price:amount"]').attr('content') ||
      '';
    current_price = parsePrice(priceText);
  }
  if (!brand && name) {
    brand = name.split(/\s+/)[0] || '';
  }

  return {
    name: name.replace(/\s+/g, ' ').trim(),
    slug: toSlug(name),
    brand: brand.trim(),
    description: description.replace(/\s+/g, ' ').trim().slice(0, 300),
    image_url,
    current_price,
    stock_status,
    product_url: parsed.toString(),
    detected_store_slug: detectStoreSlug(parsed.toString()),
  };
}
