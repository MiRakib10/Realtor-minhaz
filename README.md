# RealtorMinhaz — Next.js + Supabase Real Estate Platform

A modern **React + Next.js (App Router)** real estate website and **Admin Panel** built for **RealtorMinhaz** (`realtorminhaz`), powered by **Supabase (Postgres, Auth, Storage)** for seamless deployment on **Vercel**.

## Features

- **Public Website (`/`)**:
  - Twilight hero banner with interactive `Buy` / `Rent` / `Sell with Minhaz` search bar and global Light/Dark theme toggle.
  - Dynamic Featured Properties grid fetched live from Supabase Postgres (`public.properties`).
  - Category filtering, keyword search, budget filters, sorting, and `localStorage` Saved Properties shortlist.
  - Interactive Property Detail modal with tour booking and Mortgage Estimator integration.
  - Direct Contact & Free Valuation form saving leads + silent IP geolocation & address tracking into Supabase (`public.inquiries`).
- **Protected Admin Panel (`/admin` & `/admin/login`)**:
  - Authenticated via **Supabase Auth** (`raw_app_meta_data.role = 'admin'`) and enforced with Postgres Row Level Security (RLS).
  - **Add, Edit, and Delete Properties** (title, price, uploaded photo or URL, status, type, specs, amenities, featured toggle, full description).
  - Real photo uploads stored in **Supabase Storage** (`property-images` bucket) and served globally.
  - **Client Inquiries & Address Tracker** showing property/client addresses, follow-up status (`New`, `Contacted`, `Scheduled`, `Closed`), and silent IP geolocation.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the homepage and `http://localhost:3000/admin` for the Admin Panel.

### Environment Variables (`.env.local` & Vercel)

```env
NEXT_PUBLIC_SUPABASE_URL=https://rdgrptrycvqfoamypuut.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
ADMIN_EMAIL=admin@realtorminhaz.com
```

### Default Admin Credentials

- **Username / Email:** `minhaz` or `admin@realtorminhaz.com`
- **Password:** `minhaz123` (change anytime in Supabase Dashboard → Authentication → Users)

## Production Build

```bash
npm run build
npm run start
```
