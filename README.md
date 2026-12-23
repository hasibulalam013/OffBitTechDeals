# OffBitTechDeals

A tech price comparison and deal aggregator built for Bangladesh. **OffBitTechDeals** tracks and compares prices across major Bangladeshi retailers—starting with **Star Tech**, **TechLand BD**, and **Ryans Computers** (with built-in support for future sponsored stores)—so buyers can quickly spot the lowest price, track price drops, and avoid overpaying.

---

## Key Features

- **Side-by-Side Store Comparison:** Compare live prices, stock status (`In Stock`, `Out of Stock`, `Pre-Order`, `Upcoming`), and direct official product links across multiple retailers on one page.
- **Automated Daily Price Sync:** Scheduled **GitHub Actions** workflow runs every night at **12:00 AM BST** to fetch updated prices, flag unusual changes for review, and record history automatically.
- **30-Day Price History:** Daily snapshots stored in PostgreSQL power price trend tracking so shoppers can tell whether a deal is genuinely discounted.
- **Structured Categories & Specs:** Supports parent/subcategories (e.g., Monitors under PC Components) and JSON-based product specs for dynamic filtering.
- **Dynamic Homepage Announcement Cover:** Easily toggle and edit the homepage banner straight from the database (`site_settings`).
- **Sponsor-Ready Architecture:** Stores include `is_active` and `is_sponsored` flags so partner retailers can be added or highlighted without schema changes.
- **Security by Default:** Public visitors have read-only access via Supabase Row Level Security (RLS); all writes run strictly server-side using a private Service Role Key.

---

## Tech Stack

- **Frontend & Server:** [Next.js](https://nextjs.org/) (App Router, TypeScript) & [Tailwind CSS](https://tailwindcss.com/)
- **Database & API:** [Supabase](https://supabase.com/) (PostgreSQL + Row Level Security)
- **Automation:** GitHub Actions (nightly 12:00 AM BST sync job)
- **Hosting:** [Vercel](https://vercel.com/)

---

## Database Schema

Defined in [`supabase/schema.sql`](supabase/schema.sql):

| Table | Purpose |
| :--- | :--- |
| `categories` | Hierarchical product categories and sort order |
| `stores` | Retailer metadata, active/sponsored flags, and scraper selectors |
| `products` | Master product records with `jsonb` specs for category filters |
| `store_listings` | Maps each product to a store URL, current price, stock status, and review flag |
| `price_history` | Daily price logs per product and store for historical charts |
| `site_settings` | Key-value config (including the homepage announcement cover) |

---

## Local Setup

### 1. Clone the repository
```bash
git clone [https://github.com/hasibulalam013/OffBitTechDeals.git](https://github.com/hasibulalam013/OffBitTechDeals.git)
cd OffBitTechDeals
```

### 2. Switch to the development branch & install dependencies
```bash
git checkout dev
npm install
```

### 3. Configure environment variables
Create a `.env.local` file in the project root (never commit this file):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
ADMIN_SECRET=YOUR_STRONG_ADMIN_PASSWORD
```

### 4. Set up the database
Run `supabase/schema.sql` in your Supabase project's **SQL Editor** to create all tables, RLS policies, initial stores, and the default announcement cover.

### 5. Start the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Branching Workflow

- **`dev`** — Active development and testing branch.
- **`main`** — Production branch connected to the live Vercel deployment.

---

## Project Status

- [x] **Phase 1:** Project initialization, folder structure & GitHub branching setup
- [x] **Phase 2:** Supabase schema, RLS policies & Next.js client/server/admin helpers
- [ ] **Phase 3:** Storefront UI (Homepage, category filters & product comparison page)
- [ ] **Phase 4:** Admin panel & store/product management
- [ ] **Phase 5:** Automated 12:00 AM BST price sync via GitHub Actions
- [ ] **Phase 6:** Production deployment on Vercel
