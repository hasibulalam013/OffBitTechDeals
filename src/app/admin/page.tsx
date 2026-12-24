import { cookies } from 'next/headers';
import Navbar from '@/components/Navbar';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { AnnouncementCover, Category, Product, Store } from '@/lib/types';
import { AdminDashboard, AdminListingRow, LoginForm } from './AdminClient';

export const instant = false;

export default async function AdminPage() {
  const cookieStore = await cookies();
  const isAuthed =
    Boolean(process.env.ADMIN_SECRET) &&
    cookieStore.get('offbit_admin_session')?.value === process.env.ADMIN_SECRET;

  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100">
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-8">
          <LoginForm />
        </main>
      </div>
    );
  }

  const [
    { data: setting },
    { data: categories },
    { data: products },
    { data: stores },
    { data: listings },
  ] = await Promise.all([
    supabaseAdmin
      .from('site_settings')
      .select('value')
      .eq('key', 'announcement_cover')
      .maybeSingle(),
    supabaseAdmin.from('categories').select('*').order('sort_order', { ascending: true }),
    supabaseAdmin.from('products').select('*').order('updated_at', { ascending: false }),
    supabaseAdmin.from('stores').select('*').order('name', { ascending: true }),
    supabaseAdmin
      .from('store_listings')
      .select('id, current_price, stock_status, products ( name, brand ), stores ( name )')
      .order('last_synced_at', { ascending: false }),
  ]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <AdminDashboard
          banner={(setting?.value as AnnouncementCover | undefined) ?? null}
          categories={(categories as Category[] | null) ?? []}
          products={(products as Product[] | null) ?? []}
          stores={(stores as Store[] | null) ?? []}
          listings={(listings as unknown as AdminListingRow[] | null) ?? []}
        />
      </main>
    </div>
  );
}
