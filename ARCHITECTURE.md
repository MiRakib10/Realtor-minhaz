# RealtorMinhaz — Complete Project Architecture Guide

> **RealtorMinhaz** (`realtorminhaz`) is a full-stack real estate website and hidden founder **Admin Panel** built with **Next.js 15 (App Router)**, **React 19**, **Supabase (Postgres, Auth, Storage)**, and **Vercel**.

---

## 1. Tech Stack Overview

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js `15.5.x` (App Router) | Server Components, Route Handlers (`/api/*`), SSR, dynamic freshness |
| **UI Library** | React `19.x` | Interactive client components, modals, calculators, forms |
| **Styling** | Custom CSS (`src/app/globals.css`) | Design tokens, responsive grids, Light / Dark themes |
| **Fonts** | `Cormorant Garamond` + `Plus Jakarta Sans` | Loaded via Google Fonts `<link>` in `layout.jsx` (safe for offline builds) |
| **Database** | Supabase Postgres `17` | Stores `properties`, `inquiries`, and `appointments` with RLS |
| **Auth** | Supabase Auth (`@supabase/ssr` `0.12.7`) | Cookie-based admin sessions verified via `app_metadata.role = 'admin'` |
| **Storage** | Supabase Storage (`property-images`) | Permanent cloud hosting for property photos uploaded from `/admin` |
| **Client SDK** | `@supabase/supabase-js` `2.120.1` | Database & Storage access (no `service_role` key exposed) |
| **Geolocation** | Server-side `src/lib/geo.js` | Proxy/edge headers (`x-vercel-ip-*` / `cf-ip*`) + `ipwho.is` fallback |
| **Hosting** | Vercel (Serverless) | Production URL: `https://realtorminhaz.vercel.app` |

---

## 2. System Architecture Diagram

```mermaid
flowchart TD
    V["Public Visitor Browser"] -->|"GET / (SSR + Hydration)"| HOME["Next.js Home (src/app/page.jsx)"]
    V -->|"POST /api/inquiries (anon)"| INQ_API["/api/inquiries"]
    V -->|"POST /api/appointments (anon)"| APT_API["/api/appointments"]

    A["Admin Browser (/admin)"] -->|"POST /api/auth/login"| AUTH_API["/api/auth/*"]
    A -->|"GET /admin (SSR Guard)"| ADMIN_PAGE["src/app/admin/page.jsx"]
    A -->|"POST / PUT / DELETE"| PROP_API["/api/properties & /api/properties/[id]"]
    A -->|"POST / DELETE Image"| UPLOAD_API["/api/upload"]
    A -->|"GET / PATCH / DELETE"| INQ_API
    A -->|"GET / PATCH / DELETE"| APT_API

    HOME -->|"SELECT (public)"| SB_PG["Supabase Postgres (RLS)"]
    INQ_API --> GEO["src/lib/geo.js (IP & Device Lookup)"]
    APT_API --> GEO
    GEO -->|"Edge Headers or ipwho.is"| SB_PG
    INQ_API -->|"INSERT / Admin CRUD"| SB_PG
    APT_API -->|"INSERT / Admin CRUD"| SB_PG
    PROP_API -->|"SELECT / Admin CRUD"| SB_PG

    AUTH_API -->|"signInWithPassword / signOut"| SB_AUTH["Supabase Auth (app_metadata.role = admin)"]
    ADMIN_PAGE -->|"getUser() + role check"| SB_AUTH
    ADMIN_PAGE -->|"Load listings, inquiries, appointments"| SB_PG

    UPLOAD_API -->|"Admin Upload / Remove"| SB_ST["Supabase Storage (property-images)"]
    SB_ST -->|"Public Image URL"| V
```

---

## 3. Directory & File Map

```text
realtor minhaz/
├── .env.example                 # Template for required environment variables
├── .env.local                   # Local Supabase URL, publishable key & admin email (gitignored)
├── .gitignore                   # Ignores node_modules/, .next/, .env*.local, local data logs
├── ARCHITECTURE.md              # This step-by-step architecture guide
├── README.md                    # Quick start & customization overview
├── jsconfig.json                # Path alias @/* -> ./src/*
├── next.config.mjs              # Next.js config (images: { unoptimized: true })
├── package.json                 # Dependencies & npm scripts (dev, build, start, lint)
├── package-lock.json            # Pinned dependency lockfile
├── public/
│   └── images/                  # Static architectural imagery bundled with the app
│       ├── hero-villa.png       # Homepage hero background
│       ├── about-studio.png     # About Minhaz studio visual
│       ├── prop-villa.png       # Seeded listing rm-01
│       ├── prop-penthouse.png   # Seeded listing rm-02
│       ├── prop-townhouse.png   # Seeded listing rm-03
│       ├── prop-apartment.png   # Seeded listing rm-04
│       ├── prop-commercial.png  # Seeded listing rm-05
│       └── prop-retreat.png     # Seeded listing rm-06
└── src/
    ├── app/
    │   ├── layout.jsx           # Root HTML, fonts & pre-paint Light/Dark theme script
    │   ├── globals.css          # Full design system, responsive layout & dark mode tokens
    │   ├── page.jsx             # Dynamic Server Component homepage (loads properties)
    │   ├── admin/
    │   │   ├── page.jsx         # Protected Admin SSR page (redirects if unauthenticated)
    │   │   └── login/
    │   │       └── page.jsx     # Admin login page (hidden from public navigation)
    │   └── api/
    │       ├── auth/
    │       │   ├── login/route.js    # POST: Supabase Auth sign-in + admin role check
    │       │   ├── logout/route.js   # POST: Clear Supabase Auth session cookies
    │       │   └── me/route.js       # GET: Check active admin session
    │       ├── properties/
    │       │   ├── route.js          # GET: public list | POST: admin create
    │       │   └── [id]/route.js     # PUT: admin update | DELETE: admin delete
    │       ├── inquiries/
    │       │   └── route.js          # POST: public submit + geo | GET/PATCH/DELETE: admin
    │       ├── appointments/
    │       │   └── route.js          # POST: public book + geo | GET/PATCH/DELETE: admin
    │       └── upload/
    │           └── route.js          # POST/DELETE: admin photo upload to Supabase Storage
    ├── components/
    │   ├── HomeClient.jsx            # Main public SPA shell (nav, hero, filters, grid, footer)
    │   ├── PropertyModal.jsx         # Listing details, mortgage bridge & quick tour request
    │   ├── SavedDrawer.jsx           # localStorage shortlist drawer
    │   ├── MortgageCalculator.jsx    # Interactive payment calculator + SVG donut chart
    │   ├── AppointmentSection.jsx    # Public booking form (#appointment)
    │   ├── ContactSection.jsx        # Direct socials (WhatsApp, Gmail, FB, IG) & inquiry form
    │   ├── AdminDashboard.jsx        # Admin Studio (Properties, Appointments, Inquiries tabs)
    │   └── ThemeToggle.jsx           # Global Light/Dark theme toggle button
    └── lib/
        ├── supabase/
        │   └── server.js             # SSR cookie client & stateless public client factories
        ├── auth.js                   # resolveAdminEmail, isAdminUser, getAdminSession
        ├── properties-store.js       # Postgres CRUD & snake_case <-> camelCase mapper
        ├── inquiries-store.js        # Postgres CRUD for client inquiries
        ├── appointments-store.js     # Postgres CRUD for scheduled appointments
        └── geo.js                    # Silent server-side IP extraction, geo lookup & device parser
```

---

## 4. Step-by-Step Architecture Walkthrough

### Step 1 — Configuration & Environment Setup
1. **`jsconfig.json`** maps `@/*` imports to `./src/*` so imports stay clean (`@/lib/auth`, `@/components/...`).
2. **`next.config.mjs`** sets `images: { unoptimized: true }` so local `/images/*`, Supabase Storage URLs, and admin-pasted external image URLs all render reliably on Vercel.
3. **Environment variables** (configured in `.env.local` for local dev and in Vercel Project Settings for production):
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project API URL (`https://rdgrptrycvqfoamypuut.supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Modern publishable API key (`sb_publishable_...`), safe for RLS-protected access.
   - `ADMIN_EMAIL` — Default admin email mapped when signing in with username `minhaz` (`admin@realtorminhaz.com`).
4. **Why no `service_role` key is used**: Every privileged action runs through the logged-in admin's Supabase Auth JWT cookie so **Postgres Row Level Security (RLS)** enforces security directly at the database layer.

---

### Step 2 — Root Layout & Global Light/Dark Theme System
1. **`src/app/layout.jsx`**:
   - Sets `<html lang="en" suppressHydrationWarning>`.
   - Runs a tiny inline `<script>` inside `<head>` before first paint to read `localStorage.getItem("realtorminhaz_theme")` and apply `document.documentElement.dataset.theme` (`"light"` or `"dark"`), preventing any white flash on reload.
   - Loads `Cormorant Garamond` (display serif) and `Plus Jakarta Sans` (body sans) from Google Fonts.
2. **`src/components/ThemeToggle.jsx`**:
   - Rendered in the top bar across **all** pages (`HomeClient.jsx`, `AdminDashboard.jsx`, and `src/app/admin/login/page.jsx`).
   - Toggles `data-theme`, saves to `localStorage`, and syncs across browser tabs via the `storage` event.
3. **`src/app/globals.css`**:
   - Defines `:root` warm architectural luxury tokens (`#FAF8F5` alabaster canvas, `#F2EDE4` sand surfaces, `#14221E` deep forest charcoal, `#C49A5B` champagne gold).
   - Overrides tokens and hardcoded surface rules under `:root[data-theme="dark"]` (`#0D1513` slate-forest canvas, `#182722` elevated cards, `#D5AB6C` gold accents).

---

### Step 3 — Supabase Database Schema, RLS & Storage

Supabase project: **`realtor-minhaz`** (`rdgrptrycvqfoamypuut`, region `ap-southeast-1`, Postgres 17).

#### A. Tables

1. **`public.properties`**
   - Columns: `id` (`text` PK), `title`, `status` (`'sale' | 'rent'`), `status_label`, `type`, `price`, `price_display`, `location`, `beds`, `baths`, `sqft`, `year_built`, `featured` (`boolean`), `badge`, `image`, `summary`, `description`, `amenities` (`text[]`), `created_at`, `updated_at`.
   - Indexes: `(featured DESC, created_at DESC)`, `(status, type)`.
   - Seeded with 6 curated listings (`rm-01` through `rm-06`).

2. **`public.inquiries`**
   - Columns: `id` (`text` PK), `inquiry_type`, `name`, `phone`, `email`, `budget`, `address`, `property_location`, `ip_address`, `ip_location` (`jsonb`), `device`, `source_url`, `status` (`'New' | 'Contacted' | 'Scheduled' | 'Closed'`), `message`, `property_title`, `preferred_date`, `created_at`, `updated_at`.
   - Index: `(created_at DESC)`.

3. **`public.appointments`**
   - Columns: `id` (`text` PK), `client_name`, `client_phone`, `client_email`, `client_address`, `appointment_date` (`date`), `appointment_time`, `meeting_type`, `property_title`, `notes`, `status` (`'Pending' | 'Confirmed' | 'Completed' | 'Cancelled'`), `ip_address`, `ip_location` (`jsonb`), `device`, `created_at`, `updated_at`.
   - Indexes: `(appointment_date ASC, appointment_time ASC)`, `(created_at DESC)`.

#### B. Row Level Security (RLS) Matrix

Every table has RLS enabled. Admin policies check **`((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'`** (never user-editable `user_metadata`).

| Resource | `anon` (Public Visitor) | `authenticated` (Admin) |
| :--- | :--- | :--- |
| `public.properties` | `SELECT` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `public.inquiries` | `INSERT` only (`name` required) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `public.appointments` | `INSERT` only (`client_name`, `client_phone` required) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `storage.objects` (`property-images`) | `SELECT` (public read) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |

> **Important RLS Detail:** Public inserts inside `inquiries-store.js` and `appointments-store.js` generate their `id` in Node.js (`crypto.randomUUID()`) and call `.insert(row)` **without `.select()`**, so anonymous visitors never need `SELECT` permission on private lead/booking tables.

#### C. Storage Bucket
- Bucket name: **`property-images`** (`public = true`).
- Uploaded photos are saved as `<safe-name>-<timestamp>.<ext>` (max `8MB`, MIME validated for JPEG/PNG/WebP/GIF) and served via their permanent Supabase public CDN URL.

---

### Step 4 — Hidden Admin Authentication Flow

1. **No Public Links**: All `Admin` links were removed from the desktop navbar, mobile menu, and footer so visitors only see the client-facing website. Minhaz opens `/admin` directly.
2. **Login Flow (`/admin/login` → `POST /api/auth/login`)**:
   - `resolveAdminEmail()` in `src/lib/auth.js` maps username `minhaz` (case-insensitive) to `ADMIN_EMAIL` (`admin@realtorminhaz.com`), or accepts a full email directly.
   - Calls `supabase.auth.signInWithPassword({ email, password })` through `@supabase/ssr` (`createSupabaseServerClient()`), which writes `HttpOnly` Supabase session cookies.
   - Verifies `isAdminUser(user)` (`user.app_metadata?.role === "admin"`). Non-admin users are immediately signed out with `401`.
3. **SSR Protection (`src/app/admin/page.jsx`)**:
   - Marked `export const dynamic = "force-dynamic"`.
   - Calls `getAdminSession()` server-side (`supabase.auth.getUser()`). If null, redirects to `/admin/login`.
   - If authenticated, loads `properties`, `inquiries`, and `appointments` in parallel via `Promise.all` and renders `<AdminDashboard />`.
4. **Logout Flow (`POST /api/auth/logout`)**:
   - Calls `supabase.auth.signOut()` and clears auth cookies, redirecting to `/admin/login`.

---

### Step 5 — Public Website & Interactive Modules

1. **`src/app/page.jsx`** (`export const dynamic = "force-dynamic"`):
   - Fetches live listings from Supabase via `getAllProperties()` on every request so updates from `/admin` appear immediately on refresh.
2. **`src/components/HomeClient.jsx`**:
   - **Sticky Header**: Logo, nav (`Properties`, `Services`, `About Minhaz`, `Calculator`, `Appointments`, `Contact`), `ThemeToggle`, `Saved` badge button, and `Book Appointment` CTA.
   - **Hero Search Bar**: `Buy` / `Rent` / `Sell with Minhaz` tabs synced with live filters (keyword, dynamic property type list, max budget).
   - **Featured Properties Grid**: Filter pills (`All`, `For Sale`, `For Rent`, plus dynamic types), sort dropdown (`Featured`, `Price Asc/Desc`, `Newest`), heart Save toggle (`localStorage`), empty-state reset.
   - **Services, About Minhaz, 4-Step Process, Testimonials, Footer** (footer also includes direct social icons).
3. **`src/components/PropertyModal.jsx`**:
   - Displays full photo, specs, description, amenities, **"Estimate Mortgage for This Home"** (for `sale` listings) or **"Ask About Lease Terms"** (for `rent`), and an inline **Schedule a Viewing** form that posts to `POST /api/inquiries`.
4. **`src/components/SavedDrawer.jsx`**:
   - Slide-over shortlist drawer persisted in `localStorage` (`realtorminhaz_saved`) with one-click prefill into the Contact form.
5. **`src/components/MortgageCalculator.jsx`**:
   - Synchronized range sliders and numeric inputs for Property Price, Down Payment %, Interest Rate (safe 0% APR handling), and Term (`10`, `15`, `20`, `30` yrs) with live SVG donut ring chart and financing handoff to Contact.
6. **`src/components/AppointmentSection.jsx` (`#appointment`)**:
   - Lets visitors pick a **Meeting Type** (`In-Person Viewing`, `Office Consultation`, `Video Tour`, `Phone Call`, `Home Valuation Visit`), **Date**, **Time Slot** (`09:30 AM` – `05:30 PM`), **Property of Interest** (live from DB), contact info, address, and notes.
   - Posts to `POST /api/appointments` and displays a booking confirmation card.
7. **`src/components/ContactSection.jsx` (`#contact`)**:
   - Exports `SOCIAL_CHANNELS` and `SocialIcon` for **WhatsApp**, **Gmail**, **Facebook**, and **Instagram** (reused in the footer).
   - Renders the Consultation / Valuation form submitting to `POST /api/inquiries` with address tracking and inline validation.

---

### Step 6 — Inquiry Address & Silent IP Geolocation Tracking

Handled completely server-side inside `src/lib/geo.js` — **zero browser permission prompts**:

1. **`extractClientIp(request)`**: Reads `x-forwarded-for` (first entry), `cf-connecting-ip`, or `x-real-ip`, strips `::ffff:`, defaults to `127.0.0.1`.
2. **`resolveIpLocation(request, rawIp)`**:
   - Checks zero-latency edge headers first (`x-vercel-ip-*` on Vercel, `cf-ip*` on Cloudflare).
   - Falls back to `https://ipwho.is/<ip>` (or `https://ipwho.is/` for loopback IPs during local testing) with a strict **`2500ms` `AbortController` timeout**.
   - Gracefully returns `"Local Network (Offline)"` or `"Location unavailable"` if unreachable — never blocks form submission.
3. **`parseDeviceSummary(userAgent)`**: Produces readable strings like `Chrome on macOS`, `Safari on iOS`, `Edge on Windows`.
4. **Response Hygiene**: Both `POST /api/inquiries` and `POST /api/appointments` return only `{ ok: true, id }` to the visitor browser so IP/geolocation details are never echoed back to the client. Only authenticated admin requests (`GET /api/inquiries`, `GET /api/appointments`, `/admin`) return `ipAddress`, `ipLocation`, and `device`.

---

### Step 7 — Admin Dashboard Workflows (`src/components/AdminDashboard.jsx`)

1. **Top KPI Row (6 cards)**: Total Listings, For Sale, For Rent, Featured, Client Inquiries, and Appointments.
2. **Tab 1 — Manage Properties**:
   - Add / Edit form with Title, Status, Type, Numeric Price, optional Custom Price Display, Location, Beds/Baths/Sq Ft/Year Built, Highlight Badge, Featured toggle, Summary, Description, Amenities.
   - **Photo Uploader**: Upload directly to Supabase Storage (`POST /api/upload`), paste any image URL, or pick from the 6 built-in presets.
   - Live searchable property list with Edit and Delete actions (immediately reflected on `/`).
3. **Tab 2 — Appointments**:
   - Shows who is booked, Date & Time Slot pill, Meeting Type, Status badge (`Pending`, `Confirmed`, `Completed`, `Cancelled`), Client Name, clickable `tel:` link, Email, Property of Interest, Address with **View on Map**, Notes, and Silent IP Location.
   - Quick actions: **Call Client**, **Confirm on WhatsApp** (pre-filled message!), status dropdown (`PATCH /api/appointments`), search, status filter, **Refresh**, and **Remove**.
4. **Tab 3 — Client Inquiries**:
   - Displays **Tracked Inquiry Address** (with Google Maps link), **Silent IP Location** (city/region/country, IP, ISP, timezone, device, map pin), source URL, follow-up status selector (`New`, `Contacted`, `Scheduled`, `Closed`), live search, **Refresh**, and **Dismiss**.

---

### Step 8 — Complete API Reference

| Endpoint | Method | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Public | Sign in admin via Supabase Auth; rejects non-admin roles (`401`) |
| `/api/auth/logout` | `POST` | Public | Sign out and clear session cookies |
| `/api/auth/me` | `GET` | Public | Return `{ authenticated, user }` |
| `/api/properties` | `GET` | Public | Fetch all listings (`Cache-Control: no-store`) |
| `/api/properties` | `POST` | Admin (`401`) | Create a listing in `public.properties` |
| `/api/properties/[id]` | `PUT` | Admin (`401`) | Update an existing listing |
| `/api/properties/[id]` | `DELETE` | Admin (`401`) | Delete a listing |
| `/api/upload` | `POST` | Admin (`401`) | Upload property image (`<= 8MB`) to Supabase Storage |
| `/api/upload?filename=...` | `DELETE` | Admin (`401`) | Delete an uploaded image from Supabase Storage |
| `/api/inquiries` | `POST` | Public | Save inquiry + silent IP geo (`returns { ok, id }`) |
| `/api/inquiries` | `GET` | Admin (`401`) | List all inquiries (newest first) |
| `/api/inquiries` | `PATCH` | Admin (`401`) | Update inquiry status (`New/Contacted/Scheduled/Closed`) |
| `/api/inquiries?id=...` | `DELETE` | Admin (`401`) | Delete an inquiry |
| `/api/appointments` | `POST` | Public | Book appointment + silent IP geo (`returns { ok, id }`) |
| `/api/appointments` | `GET` | Admin (`401`) | List all booked appointments |
| `/api/appointments` | `PATCH` | Admin (`401`) | Update appointment status (`Pending/Confirmed/Completed/Cancelled`) |
| `/api/appointments?id=...` | `DELETE` | Admin (`401`) | Delete an appointment |

---

### Step 9 — Local Development, Deployment & Customization

#### Run Locally
```bash
npm install
npm run dev
```
- Public website: `http://localhost:3000`
- Admin Panel: `http://localhost:3000/admin` (redirects to `/admin/login`)

#### Production Build
```bash
npm run build
npm run start
```

#### Customize Minhaz's Details
1. **WhatsApp, Gmail, Facebook & Instagram Links**: Edit `SOCIAL_CHANNELS` at the top of `src/components/ContactSection.jsx` and the matching `mailto:` / `tel:` links in the contact detail cards.
2. **Admin Password**: Update directly inside **Supabase Dashboard → Authentication → Users** for `admin@realtorminhaz.com` (never store secrets in Git).
3. **Founder Portrait**: Place Minhaz's real photo in `public/images/minhaz-portrait.jpg` and replace `/images/about-studio.png` in `src/components/HomeClient.jsx`.
4. **Deployment Pipeline (GitHub → Vercel)**:
   - Git remote: `https://github.com/MiRakib10/Realtor-minhaz.git` (`main`).
   - Vercel project: `realtor_minhaz` (`https://realtorminhaz.vercel.app`).
   - Ensure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are configured across `production`, `preview`, and `development` in Vercel.
   - To enable automatic deploys on every `git push`, confirm **Vercel → Project Settings → Git** is linked to `MiRakib10/Realtor-minhaz`.
