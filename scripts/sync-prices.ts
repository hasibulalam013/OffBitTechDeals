import { createClient } from '@supabase/supabase-js';
import { scrapeProductUrl } from '../src/lib/scraper';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

async function main() {
  const { data: listings, error } = await supabase
    .from('store_listings')
    .select('id, product_id, product_url, current_price, stock_status');

  if (error) {
    console.error('Failed to fetch store listings:', error.message);
    process.exit(1);
  }

  if (!listings || listings.length === 0) {
    console.log('No store listings to sync.');
    return;
  }

  console.log(`Syncing ${listings.length} store listings...`);
  let updated = 0;
  let failed = 0;

  for (const row of listings) {
    try {
      const scraped = await scrapeProductUrl(row.product_url);
      const nextPrice = scraped.current_price ?? row.current_price;
      const nextStock = scraped.stock_status ?? row.stock_status;

      const { error: updateErr } = await supabase
        .from('store_listings')
        .update({
          current_price: nextPrice,
          stock_status: nextStock,
          last_synced_at: new Date().toISOString(),
        })
        .eq('id', row.id);

      if (updateErr) throw updateErr;

      if (nextPrice != null) {
        await supabase.from('price_history').insert({
          listing_id: row.id,
          price: nextPrice,
          stock_status: nextStock,
        });
      }

      updated++;
      console.log(`OK [${row.id}] -> ${nextPrice ?? 'TBA'} (${nextStock})`);
    } catch (err) {
      failed++;
      console.error(
        `FAIL [${row.product_url}]:`,
        err instanceof Error ? err.message : err
      );
    }

    // Small polite delay between requests
    await new Promise((r) => setTimeout(r, 1500));
  }

  console.log(`Done. Updated: ${updated}, Failed: ${failed}`);
}

main();
