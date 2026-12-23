# OffBitTechDeals

### Bangladesh Tech Prices, Compared in One Place

OffBitTechDeals is a tech price comparison and deal aggregator built for buyers in Bangladesh. Instead of opening five tabs to check if a GPU, monitor, or SSD is actually a good deal, it pulls pricing, stock status, and daily history from major local retailers—including **Star Tech**, **TechLand BD**, and **Ryans Computers**—onto one page.

## Features

**For shoppers**

- Side-by-side price comparison across major Bangladeshi tech retailers with direct links to each official product page
- Clear stock status for every listing (`In Stock`, `Out of Stock`, `Pre-Order`, `Upcoming`)
- 30-day price history charts to tell real discounts from markups
- Category and spec-based filtering across components, monitors, laptops, and accessories
- Dynamic homepage announcement banner for featured drops and notices

**For admins**

- Protected `/admin` panel for managing products, categories, store listings, and the homepage announcement cover
- Support for adding new or sponsored partner stores via `is_active` and `is_sponsored` flags without changing the database schema
- Review queue (`needs_review`) that flags unusual price changes caught by the nightly sync

## What is in this repository

| Folder / File | Contents |
| :--- | :--- |
| `src/app/` | Next.js App Router pages, storefront UI, and protected `/admin` routes |
| `src/lib/supabase/` | Supabase helpers: `client.ts` (browser), `server.ts` (SSR), and `admin.ts` (server-only writes) |
| `supabase/schema.sql` | PostgreSQL database schema, constraints, RLS policies, and seed data |
| `.github/workflows/` | Automated nightly GitHub Actions workflow for price syncing |
| `.env.local` | Local secret keys (ignored by Git, never uploaded) |
| `package.json` | Project dependencies and scripts |

## Backend and database

- **Database:** Supabase hosts the PostgreSQL database in the Singapore (`ap-southeast-1`) region for low latency in Bangladesh.
- **Security:** Row-level security (RLS) is enabled on all tables. Public visitors have read-only (`SELECT`) access, while all writes require the server-side `SUPABASE_SERVICE_ROLE_KEY`.
- **Flexible schema:** Product specifications are stored as `jsonb` so each category can define its own filterable attributes. Stores keep CSS selector fields (`price_selector`, `stock_selector`) for automated scraping.

Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase project's **SQL Editor** to create all tables, policies, and initial seed data.

## Automated price sync

A scheduled GitHub Actions workflow runs daily at **12:00 AM BST** to check product URLs on Star Tech, TechLand BD, and Ryans Computers, update current prices and stock status, append a daily snapshot to `price_history`, and flag abnormal price jumps (`needs_review`) for manual review.

**Limits:** retailer page layouts can change without notice, so CSS selectors may occasionally need updates.

## Run it locally

1. Clone the repository:
   ```bash
   git clone [https://github.com/hasibulalam013/OffBitTechDeals.git](https://github.com/hasibulalam013/OffBitTechDeals.git)
   cd OffBitTechDeals
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env.local` file in the project root with your Supabase keys and an admin password:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   ADMIN_SECRET=YOUR_STRONG_ADMIN_PASSWORD
   ```
4. Initialize the database by running `supabase/schema.sql` in the Supabase SQL Editor.
5. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Outside services

- **Supabase:** PostgreSQL database, Data API, and row-level security
