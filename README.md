# OffBitTechDeals

[![Branch: dev](https://img.shields.io/badge/branch-dev-blue)](https://github.com/hasibulalam013/OffBitTechDeals/tree/dev)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?logo=next.js)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3ECF8E?logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-Styling-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](#license)

> **Note**
>
> Development happens on the `dev` branch and merges into `main` for production releases on Vercel. **Phase 1** (scaffolding & Git branching) and **Phase 2** (PostgreSQL schema, RLS policies, and Supabase SSR helpers) are complete; the storefront UI, admin panel, and automated midnight sync workflow are scheduled across Phases 3–6.

**OffBitTechDeals** is a tech price comparison and deal aggregator built for the Bangladeshi hardware market. It centralizes pricing, availability, and historical trends from major retailers—starting with **Star Tech**, **TechLand BD**, and **Ryans Computers**—behind a fast Next.js App Router storefront and a secure Supabase (PostgreSQL) backend. Key features and design goals include:

* **Data Integrity and Usability**
  * **Normalized Multi-Store Model:** Separates master product records (`products`) from per-retailer listings (`store_listings`), enabling clean side-by-side price comparison without duplicating specifications or metadata.
  * **Sponsor-Ready Store Registry:** Stores include `is_active` and `is_sponsored` flags plus customizable `price_selector` and `stock_selector` fields so new or partnered retailers can be onboarded without schema migrations.
  * **Strict Row Level Security (RLS):** Every table enables PostgreSQL RLS with public read-only policies (`SELECT` for storefront visitors). All writes are restricted strictly to server-side contexts authenticated via `SUPABASE_SERVICE_ROLE_KEY`.
  * **Dynamic Specification Schema:** Product specs are stored as `jsonb`, allowing category-specific filtering (e.g., Monitors under PC Components) without rigid column sprawl.

* **Planned Storefront & Automation Workloads**
  * **Side-by-Side Comparison:** Displays live prices, stock states (`In Stock`, `Out of Stock`, `Pre-Order`, `Upcoming`), and direct official retailer links per product.
  * **Automated Daily Price Sync:** Scheduled GitHub Actions workflow running daily at **12:00 AM BST** to refresh retailer pricing, append daily snapshots, and flag anomalies via `needs_review`.
  * **30-Day Price History:** Tracks daily price entries per `(product_id, store_id, recorded_date)` to distinguish real discounts from inflated markups.
  * **Configurable Homepage Banner:** Reads the announcement cover (`announcement_cover`) from `site_settings` so headline copy, status badges, and CTAs can be updated dynamically.

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                         OffBitTechDeals Flow                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  [Public Visitors] ──► [Next.js App Router (Vercel)]                    │
│                              │                                          │
│                              ├──► src/lib/supabase/client.ts (browser)  │
│                              ├──► src/lib/supabase/server.ts (SSR/RSC)  │
│                              └──► Read-only via Anon/Publishable Key    │
│                                                                         │
│  [Admin Panel / GitHub Actions 12:00 AM BST Sync]                       │
│                              │                                          │
│                              └──► src/lib/supabase/admin.ts             │
│                                   Write access via Service Role Key     │
│                                                                         │
│                              ▼                                          │
│                  [Supabase PostgreSQL (ap-southeast-1)]                 │
│     categories · stores · products · store_listings · price_history     │
│                         · site_settings (RLS On)                        │
└─────────────────────────────────────────────────────────────────────────┘
```

### Documentation & Key Files

* [`supabase/schema.sql`](supabase/schema.sql) — Database tables, constraints, RLS policies, and seed data
* [`src/lib/supabase/client.ts`](src/lib/supabase/client.ts) — Browser Supabase client helper (`@supabase/ssr`)
* [`src/lib/supabase/server.ts`](src/lib/supabase/server.ts) — Server Component & Server Action Supabase client (`@supabase/ssr`)
* [`src/lib/supabase/admin.ts`](src/lib/supabase/admin.ts) — Privileged server-only client (`@supabase/supabase-js` + Service Role Key)

## Database Schema

Defined in [`supabase/schema.sql`](supabase/schema.sql) and deployed on Supabase (**Singapore / `ap-southeast-1`** recommended for lowest latency to Bangladesh).

| Table | Primary Key / Unique Constraints | Purpose |
| :--- | :--- | :--- |
| `categories` | `id (uuid)`, `slug (unique)` | Hierarchical category tree via nullable `parent_id` and `sort_order` |
| `stores` | `id (uuid)`, `slug (unique)` | Retailer metadata, `is_active` / `is_sponsored` flags, and CSS selectors |
| `products` | `id (uuid)`, `slug (unique)` | Master product entries with `brand`, `image_url`, and `jsonb` `specs` |
| `store_listings` | `id (uuid)`, `(product_id, store_id)` | Store-specific URL, `current_price`, `stock_status`, `needs_review`, and `last_synced_at` |
| `price_history` | `id (uuid)`, `(product_id, store_id, recorded_date)` | Daily historical price snapshots for 30-day trend charts |
| `site_settings` | `key (text)` | Key-value JSON configuration (seeded with `announcement_cover`) |

## Check out source code

Clone the repository and switch to the active development branch:

```bash
git clone [https://github.com/hasibulalam013/OffBitTechDeals.git](https://github.com/hasibulalam013/OffBitTechDeals.git)
cd OffBitTechDeals
git checkout dev
```

## Prerequisites

* **Node.js** (LTS recommended) and **npm**
* **Git**
* A **Supabase** account and project (Free tier supported)

Install project dependencies:

```bash
npm install
```

## Configuration & environment variables

Create a `.env.local` file in the project root (ignored by `.gitignore` — **never commit this file**):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
ADMIN_SECRET=YOUR_STRONG_ADMIN_PASSWORD
```

### Variable reference

| Variable | Visibility | Where to find it / Notes |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client & Server) | Supabase Dashboard → **Project Settings → Data API** (or **Connect**) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (Client & Server) | Supabase Dashboard → **Project Settings → API Keys** (*Publishable key*) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret (Server-only)** | Supabase Dashboard → **Project Settings → API Keys** (*Secret key*) |
| `ADMIN_SECRET` | **Secret (Server-only)** | User-defined password used to guard `/admin` routes |

### Initialize the database

1. Create a Supabase project (recommended region: **Singapore / `ap-southeast-1`**).
2. Open **SQL Editor → New query** in the Supabase Dashboard.
3. Paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

This creates all 6 tables, enables Row Level Security with public read-only policies, seeds the 3 default retailers (**Star Tech**, **TechLand BD**, **Ryans Computers**), and inserts the default `announcement_cover` record in `site_settings`.

## Development commands

```bash
# Start the local Next.js development server (http://localhost:3000)
npm run dev

# Build the production bundle locally
npm run build

# Start the built production server
npm run start

# Run ESLint checks
npm run lint
```

### Git branching workflow

* **`dev`** — Active development and testing branch. Commit and push all in-progress changes here.
* **`main`** — Production branch. Merge `dev` into `main` via Pull Request once features are verified.

```bash
# Sync local main after merging a Pull Request on GitHub
git checkout main && git pull origin main && git checkout dev
```

## Roadmap

* [x] **Phase 1:** Next.js App Router initialization, folder structure & GitHub branching (`main` / `dev`)
* [x] **Phase 2:** Supabase PostgreSQL schema, RLS policies, initial seeds & client/server/admin helpers
* [ ] **Phase 3:** Storefront UI (Homepage, announcement cover, category filters & product comparison page)
* [ ] **Phase 4:** Protected Admin panel (`/admin`) for product, store, and announcement management
* [ ] **Phase 5:** Automated nightly **12:00 AM BST** price sync & anomaly flagging via GitHub Actions
* [ ] **Phase 6:** Production deployment and environment configuration on Vercel

## Report issues

Please use the [GitHub Issues](https://github.com/hasibulalam013/OffBitTechDeals/issues) tracker to report bugs or suggest features.

## License

OffBitTechDeals is released under the MIT License.
