# RealtorMinhaz — Step-by-Step Build Prompts (`PROMPT.md`)

Use these sequential prompts (based on [`ARCHITECTURE.md`](./ARCHITECTURE.md)) to rebuild the entire **RealtorMinhaz** full-stack real estate website and hidden Admin Panel from scratch with **Next.js 15 (App Router)**, **React 19**, **Supabase (Postgres, Auth, Storage)**, and **Vercel**.

> **How to use:** Run **Master Context** once, then paste **Step 1 → Step 10** one at a time (or combine all steps if building in one pass).

---

## Master Context (Paste First)

```text
You are a senior full-stack Next.js and Supabase engineer. Build a production-ready real estate website and hidden founder Admin Panel named "RealtorMinhaz" (realtorminhaz) for founder Minhaz.

Tech stack:
- Next.js 15 (App Router, JavaScript/JSX) + React 19
- Custom CSS design system (no Tailwind required) with Light & Dark themes
- Google Fonts via <link> tags in layout.jsx: "Cormorant Garamond" (display serif) + "Plus Jakarta Sans" (UI sans) — do NOT use next/font/google so offline builds succeed
- Supabase Postgres 17 + Supabase Auth (@supabase/ssr) + Supabase Storage (bucket: "property-images")
- Deployed on Vercel (serverless — zero local filesystem writes for runtime data or uploads)

Non-negotiable rules:
1. Brand spelling is always "RealtorMinhaz".
2. Never expose a Supabase service_role or secret key. Use ONLY NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (with fallback to NEXT_PUBLIC_SUPABASE_ANON_KEY).
3. Admin authorization MUST check raw_app_meta_data.role === 'admin' (never user_metadata) both in Next.js and in Postgres RLS policies.
4. Public anonymous inserts into inquiries and appointments MUST generate IDs server-side and call .insert(row) WITHOUT .select() so anon never needs SELECT permissions.
5. Keep /admin and /admin/login completely hidden from public navigation (no Admin links in header, mobile menu, or footer, and no mention of an admin inbox on the public page).
6. Use silent server-side IP geolocation (never call navigator.geolocation in the browser), and return minimal { ok: true, id } responses on public POSTs.
7. Mark dynamic pages and routes with export const dynamic = "force-dynamic"; so updates from /admin reflect immediately on /.
```

---

## Step 1 — Project Setup, Config & Imagery

```text
Step 1: Initialize the RealtorMinhaz Next.js 15 App Router project.

1. Create package.json with scripts (dev, build, start, lint) and dependencies:
   - next (^15.3.0), react (^19.0.0), react-dom (^19.0.0)
   - Pin exact versions for @supabase/supabase-js and @supabase/ssr (npm install --save-exact @supabase/supabase-js @supabase/ssr)
2. Create next.config.mjs with images: { unoptimized: true }.
3. Create jsconfig.json mapping "@/*" to "./src/*".
4. Create .gitignore ignoring node_modules/, .next/, out/, .env*.local, .DS_Store, and local logs.
5. Create .env.example with:
   - NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   - ADMIN_EMAIL=admin@realtorminhaz.com
   (Also create .env.local with real project credentials — never commit .env.local.)
6. Place 8 high-resolution architectural images in public/images/:
   - hero-villa.png (twilight contemporary luxury residence with reflecting pool, 16:9)
   - about-studio.png (warm boutique real estate advisory desk with blueprints and keys, 4:3 — no random person's face)
   - prop-villa.png, prop-penthouse.png, prop-townhouse.png, prop-apartment.png, prop-commercial.png, prop-retreat.png (all 4:3)
```

---

## Step 2 — Supabase Database Schema, RLS, Storage & Admin User

```text
Step 2: Set up Supabase Postgres schema, Row Level Security (RLS), Storage bucket, seed data, and admin user.

1. Create migration "create_realtorminhaz_schema":
   - Table public.properties:
     id text PK, title text NOT NULL, status text CHECK (status IN ('sale','rent')), status_label text NOT NULL,
     type text NOT NULL, price numeric CHECK (price >= 0), price_display text NOT NULL, location text NOT NULL,
     beds integer DEFAULT 0, baths numeric DEFAULT 0, sqft integer DEFAULT 0, year_built integer NOT NULL,
     featured boolean DEFAULT false, badge text DEFAULT '', image text NOT NULL, summary text DEFAULT '',
     description text NOT NULL, amenities text[] DEFAULT '{}', created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now().
     Indexes: (featured DESC, created_at DESC) and (status, type).
   - Table public.inquiries:
     id text PK, inquiry_type text NOT NULL, name text NOT NULL CHECK (char_length(trim(name)) > 0),
     phone text DEFAULT '', email text DEFAULT '', budget text DEFAULT '', address text DEFAULT '',
     property_location text DEFAULT '', ip_address text DEFAULT '', ip_location jsonb, device text DEFAULT '',
     source_url text DEFAULT '', status text DEFAULT 'New' CHECK (status IN ('New','Contacted','Scheduled','Closed')),
     message text DEFAULT '', property_title text DEFAULT '', preferred_date text DEFAULT '',
     created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now().
     Index: (created_at DESC).
   - Table public.appointments:
     id text PK, client_name text NOT NULL CHECK (char_length(trim(client_name)) > 0),
     client_phone text NOT NULL CHECK (char_length(trim(client_phone)) > 0),
     client_email text DEFAULT '', client_address text DEFAULT '', appointment_date date NOT NULL,
     appointment_time text NOT NULL CHECK (char_length(trim(appointment_time)) > 0),
     meeting_type text DEFAULT 'In-Person Viewing', property_title text DEFAULT '', notes text DEFAULT '',
     status text DEFAULT 'Pending' CHECK (status IN ('Pending','Confirmed','Completed','Cancelled')),
     ip_address text DEFAULT '', ip_location jsonb, device text DEFAULT '',
     created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now().
     Indexes: (appointment_date ASC, appointment_time ASC) and (created_at DESC).

2. Apply explicit GRANTs and enable RLS on all three tables:
   - public.properties: SELECT for anon & authenticated (USING true); INSERT/UPDATE/DELETE for authenticated ONLY when ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin' (include both USING and WITH CHECK on UPDATE).
   - public.inquiries: INSERT for anon & authenticated (WITH CHECK char_length(trim(name)) > 0); SELECT/UPDATE/DELETE for authenticated admin only.
   - public.appointments: INSERT for anon & authenticated (WITH CHECK non-empty client_name and client_phone); SELECT/UPDATE/DELETE for authenticated admin only.

3. Create public Storage bucket "property-images" (public = true) with policies on storage.objects:
   - SELECT for public where bucket_id = 'property-images'
   - INSERT/UPDATE/DELETE for authenticated where bucket_id = 'property-images' AND ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'.

4. Seed 6 curated listings (rm-01 through rm-06) mapped to /images/prop-*.png:
   - rm-01: The Emerald Courtyard Villa ($845,000, For Sale, Villa, 4 bd, 4 ba, 3,450 sq ft, featured)
   - rm-02: Skyline Terrace Penthouse ($620,000, For Sale, Apartment, 3 bd, 3 ba, 2,280 sq ft, featured)
   - rm-03: Oakridge Modern Townhouse ($495,000, For Sale, House, 3 bd, 2.5 ba, 2,100 sq ft, featured)
   - rm-04: The Atelier Residence ($2,850/mo, For Rent, Apartment, 2 bd, 2 ba, 1,350 sq ft)
   - rm-05: Meridian Glass Pavilion ($1,150,000, For Sale, Commercial, 0 bd, 4 ba, 4,800 sq ft, featured)
   - rm-06: Willow Creek Lake Retreat ($3,600/mo, For Rent, Villa, 3 bd, 3 ba, 2,650 sq ft)

5. Create the Supabase Auth admin user (admin@realtorminhaz.com), confirm email_confirmed_at, and set raw_app_meta_data = '{"role":"admin"}'.
6. Run Supabase security advisors and confirm zero table/RLS/storage lints.
```

---

## Step 3 — Root Layout, Theme System & Global CSS

```text
Step 3: Build the global layout, zero-flash Light/Dark theme toggle, and design system CSS.

1. Create src/app/layout.jsx:
   - Metadata title: "RealtorMinhaz — Modern Real Estate Advisory & Curated Properties".
   - Set <html lang="en" suppressHydrationWarning>.
   - Add an inline <script> inside <head> before first paint to read localStorage.getItem("realtorminhaz_theme") and set document.documentElement.dataset.theme when "dark" or "light".
   - Load Cormorant Garamond and Plus Jakarta Sans from Google Fonts via <link> tags.
2. Create src/components/ThemeToggle.jsx ("use client"):
   - Reads/persists "realtorminhaz_theme" in localStorage, updates document.documentElement.dataset.theme, syncs across tabs via window "storage" listener, and renders a pill button (.theme-toggle-btn) with inline Sun/Moon SVG icon and accessible label.
3. Create src/app/globals.css:
   - Light theme tokens in :root (warm alabaster #FAF8F5 canvas, #F2EDE4 sand surfaces, #FFFFFF cards, #14221E deep forest charcoal, #C49A5B burnished champagne gold, subtle #E6DFD3 borders).
   - Complete dark theme overrides under :root[data-theme="dark"] (#0D1513 canvas, #131F1B sand, #182722 cards, #F3EFE6 primary text, #D5AB6C gold accents) covering scrolled header, hero search card, inputs, buttons, badges, modals, social cards, time slots, and Admin IP geo blocks.
   - Include responsive breakpoints across desktop, tablet, and mobile (~390px) with zero horizontal overflow.
```

---

## Step 4 — Server Libraries (`src/lib/*`)

```text
Step 4: Implement all server-side helper libraries under src/lib/.

1. src/lib/supabase/server.js:
   - getSupabaseConfig() returning { url, key } from NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (fallback NEXT_PUBLIC_SUPABASE_ANON_KEY).
   - createSupabaseServerClient() using createServerClient from @supabase/ssr with awaited Next.js 15 cookies() (getAll + safe try/catch setAll).
   - createSupabasePublicClient() using createClient from @supabase/supabase-js with persistSession: false and autoRefreshToken: false.

2. src/lib/auth.js:
   - resolveAdminEmail(input): maps empty or "minhaz" (case-insensitive) to process.env.ADMIN_EMAIL || "admin@realtorminhaz.com", else returns trimmed lowercase email.
   - isAdminUser(user): returns true iff user?.app_metadata?.role === "admin".
   - getAdminSession(): calls supabase.auth.getUser(), checks isAdminUser(user), returns { id, email, username } or null.

3. src/lib/properties-store.js:
   - Map DB snake_case <-> JS camelCase (status_label, price_display, year_built, created_at, updated_at).
   - formatPriceDisplay(price, status, customDisplay) formatting "$845,000" for sale or "$2,850/mo" for rent.
   - Functions: getAllProperties(supabase?), createProperty(payload, supabase), updateProperty(id, payload, supabase), deleteProperty(id, supabase).

4. src/lib/inquiries-store.js:
   - Normalize ipLocation objects and validate status against ["New", "Contacted", "Scheduled", "Closed"].
   - Functions: getAllInquiries(supabase), createInquiry(payload) [uses createSupabasePublicClient() and inserts WITHOUT .select()], updateInquiryStatus(id, status, supabase), deleteInquiry(id, supabase).

5. src/lib/appointments-store.js:
   - Validate status against ["Pending", "Confirmed", "Completed", "Cancelled"].
   - Functions: getAllAppointments(supabase) [ordered by appointment_date ASC, created_at DESC], createAppointment(payload) [uses createSupabasePublicClient() and inserts WITHOUT .select()], updateAppointmentStatus(id, status, supabase), deleteAppointment(id, supabase).

6. src/lib/geo.js (100% server-side, silent):
   - extractClientIp(request): checks x-forwarded-for (first entry), cf-connecting-ip, x-real-ip, strips "::ffff:", defaults to "127.0.0.1".
   - isPrivateOrLoopbackIp(ip): handles loopback & RFC1918/link-local ranges.
   - parseDeviceSummary(userAgent): returns friendly labels like "Chrome on macOS", "Safari on iOS", "Edge on Windows".
   - resolveIpLocation(request, rawIp): reads Vercel/Cloudflare geo headers first (x-vercel-ip-* / cf-ip*), then falls back to https://ipwho.is/<ip> (or https://ipwho.is/ for loopback) with a strict 2500ms AbortController timeout and graceful offline fallback.
```

---

## Step 5 — App Router API Routes (`src/app/api/*`)

```text
Step 5: Create all Next.js App Router API routes with strict auth checks and dynamic freshness.

1. src/app/api/auth/login/route.js — POST: calls resolveAdminEmail + supabase.auth.signInWithPassword; verifies isAdminUser (else signs out and returns 401); returns { ok: true, user }.
2. src/app/api/auth/logout/route.js — POST: calls supabase.auth.signOut(); returns { ok: true }.
3. src/app/api/auth/me/route.js — GET: returns { authenticated, user } via getAdminSession().
4. src/app/api/properties/route.js (force-dynamic) — GET: public list with Cache-Control: no-store; POST (admin 401): validates title, location, positive price, description, inserts via authenticated client (201).
5. src/app/api/properties/[id]/route.js — PUT (admin 401): awaits context.params, updates listing (200/404); DELETE (admin 401): deletes listing (200/404).
6. src/app/api/upload/route.js — POST (admin 401): accepts multipart/form-data "file", validates MIME (jpg/png/webp/gif) and size (<= 8MB), uploads to Supabase Storage bucket "property-images", returns 201 { url: publicUrl, filename }; DELETE (admin 401): removes ?filename=... from bucket (rejecting "..").
7. src/app/api/inquiries/route.js (force-dynamic) — POST (public): validates name + (phone or email), enriches silently via geo.js, saves to Supabase, returns ONLY { ok: true, id } (201); GET/PATCH/DELETE (admin 401): full lead management.
8. src/app/api/appointments/route.js (force-dynamic) — POST (public): validates clientName, clientPhone, YYYY-MM-DD appointmentDate, appointmentTime, enriches silently via geo.js, saves to Supabase, returns ONLY { ok: true, id } (201); GET/PATCH/DELETE (admin 401): full booking management.
```

---

## Step 6 — Public Homepage (`src/app/page.jsx` & `HomeClient.jsx`)

```text
Step 6: Build the dynamic Server Component homepage and interactive public shell.

1. src/app/page.jsx:
   - Export const dynamic = "force-dynamic";
   - Fetch live listings via getAllProperties() and pass initialProperties to <HomeClient />.
2. src/components/HomeClient.jsx ("use client"):
   - Sticky scroll-aware header: RealtorMinhaz geometric roofline logo, nav links (Properties, Services, About Minhaz, Calculator, Appointments, Contact — NO Admin link!), ThemeToggle, Saved Properties badge button, "Book Appointment" gold CTA, and responsive mobile drawer.
   - Full-bleed hero (/images/hero-villa.png) with dark gradient scrim, eyebrow, serif headline "Curated Homes. Personal Guidance.", embedded Buy/Rent/Sell search card (keyword, dynamic type dropdown, max budget), and authentic trust strip ("100% Verified Listings", "Direct 1-on-1 Advisory with Minhaz", "Transparent Market Pricing", "7-Day Private Viewing Support").
   - Featured Properties section: category filter pills (All, For Sale, For Rent, plus dynamic property types), sort selector (Featured, Price Low→High, Price High→Low, Newest), live result count, 3-column card grid with favorite heart toggles (localStorage key "realtorminhaz_saved"), empty-state reset.
   - Services section (4 cards: Residential Buying, Property Selling, Rentals & Leasing, Investment & Commercial).
   - About Minhaz section (/images/about-studio.png + 3 core pillars).
   - 4-Step Process strip (dark editorial section).
   - Render <MortgageCalculator />, Testimonials (3 cards), <AppointmentSection />, and <ContactSection />.
   - Footer with brand mark, Explore links (NO Admin link), Property Types quick filters, social icons (reusing SOCIAL_CHANNELS and SocialIcon), newsletter form, and copyright.
   - Toast notification stack, <PropertyModal />, and <SavedDrawer />.
```

---

## Step 7 — Property Modal, Saved Drawer & Mortgage Calculator

```text
Step 7: Build the three interactive public utility components.

1. src/components/PropertyModal.jsx:
   - Closes on backdrop click, Escape key, or close button.
   - Shows full photo, status badge, price, title, location, specs, description, amenities list.
   - Inline "Schedule a Viewing with Minhaz" form (name, phone/WhatsApp, optional address, preferred date) posting to POST /api/inquiries.
   - Shows "Estimate Mortgage for This Home" for sale listings (pre-fills calculator & scrolls to #calculator) or "Ask About Lease Terms" for rent listings.

2. src/components/SavedDrawer.jsx:
   - Slide-over shortlist drawer synced with localStorage ("realtorminhaz_saved").
   - Supports View Details, Remove, and "Ask Minhaz About Saved Homes" (prefills Contact form with titles and locations).

3. src/components/MortgageCalculator.jsx:
   - Synchronized range sliders and numeric inputs: Property Price, Down Payment %, Interest Rate APR (safe 0% edge case — no NaN/division by zero), and Loan Term buttons (10, 15, 20, 30 yrs).
   - Live dark summary panel with animated SVG donut ring chart (Principal vs Total Interest), formatted monthly payment, breakdown rows, and "Discuss Financing with Minhaz" CTA pre-filling Contact.
```

---

## Step 8 — Appointment Booking & Social Contact Sections

```text
Step 8: Build the Appointment Booking system and Social Contact section.

1. src/components/AppointmentSection.jsx (#appointment):
   - Two-column layout: editorial intro panel (daily hours, direct confirmation, in-person/video) + booking form card.
   - Form fields: Meeting Type (In-Person Viewing, Office Consultation, Video Tour, Phone Call, Home Valuation Visit), Preferred Date (min today), clickable Time Slot pills (09:30 AM, 11:00 AM, 01:00 PM, 02:30 PM, 04:00 PM, 05:30 PM), Property of Interest (General Consultation + live properties list), Full Name*, Phone/WhatsApp*, Email (optional), Your/Property Address, Notes.
   - Submits to POST /api/appointments and shows a booking confirmation card with "Book Another Appointment".

2. src/components/ContactSection.jsx (#contact):
   - Export SOCIAL_CHANNELS and SocialIcon for:
     - WhatsApp (green icon, https://wa.me/...)
     - Gmail (red icon, https://mail.google.com/mail/?view=cm&to=realtorminhaz@gmail.com...)
     - Facebook (blue icon, https://facebook.com/realtorminhaz)
     - Instagram (gradient icon, https://instagram.com/realtorminhaz)
   - Contact info column with Gmail, Phone/WhatsApp, daily hours, and a 2x2 Social & Messaging card grid.
   - Keep public promise note free of any mention of an "admin inbox".
   - Consultation/Valuation form (inquiryType, budget, name*, phone*, email*, address, message) posting to POST /api/inquiries with inline validation and confirmation state.
```

---

## Step 9 — Hidden Admin Login & Admin Studio Dashboard

```text
Step 9: Build the hidden, SSR-protected Admin Login and Admin Dashboard.

1. src/app/admin/login/page.jsx ("use client"):
   - Top-right ThemeToggle bar.
   - Checks /api/auth/me on mount and redirects to /admin if already authenticated.
   - Branded login card (Username or Email, Password with Show/Hide toggle, inline error banner, POST /api/auth/login -> /admin).
   - "Back to RealtorMinhaz Home" link.

2. src/app/admin/page.jsx (force-dynamic Server Component):
   - Checks await getAdminSession(); redirects to /admin/login if unauthenticated.
   - Fetches getAllProperties, getAllInquiries, and getAllAppointments in parallel via Promise.all and renders <AdminDashboard />.

3. src/components/AdminDashboard.jsx ("use client"):
   - Dark topbar with RealtorMinhaz Admin Studio logo, ThemeToggle, signed-in user badge, "View Live Website" link, and "Log Out" button.
   - 6-card KPI row (Total Listings, For Sale, For Rent, Featured, Client Inquiries, Appointments) responsive 6 -> 3 -> 2 columns.
   - 3 tabs: Manage Properties (N), Appointments (N + pending badge), Client Inquiries (N).
   - Manage Properties tab: Add/Edit form (all property fields + file upload via POST /api/upload + image URL input + 6 preset image chips + featured toggle) alongside searchable live listings list (Edit / Delete with confirmation).
   - Appointments tab: status filter (All/Pending/Confirmed/Completed/Cancelled), search, Refresh button, cards displaying booked Date & Time pill, Meeting Type, Status badge, Client Name, tel: link, "Call Client" & pre-filled "Confirm on WhatsApp" buttons, address + Google Maps link, notes, IP/geo/device footer, status dropdown (PATCH /api/appointments), and Remove (DELETE /api/appointments).
   - Client Inquiries tab: live search (including address/city/country/ISP/IP), Refresh button, Tracked Inquiry Address card with Google Maps link, Silent IP Location box (city/region/country, IP, ISP, timezone, device, IP Map Pin link), status dropdown (PATCH /api/inquiries), and Dismiss (DELETE /api/inquiries).
```

---

## Step 10 — Build, Verify End-to-End, Push to GitHub & Deploy to Vercel

```text
Step 10: Verify, commit, push, and deploy RealtorMinhaz to Vercel.

1. Run npm run build and verify exit code 0 with zero compile, lint, or type errors.
2. Run a full end-to-end verification script against next start checking:
   - GET / returns 200 with seeded Supabase listings, Facebook/Gmail/Instagram/WhatsApp links, Appointment section, ThemeToggle, and zero public /admin links.
   - GET /admin unauthenticated redirects to /admin/login; unauthenticated admin API calls return 401.
   - POST /api/auth/login with admin credentials succeeds (200) and sets Supabase cookies; GET /admin returns 200.
   - POST /api/upload saves a PNG to Supabase Storage and its public URL serves 200 image/png.
   - POST /api/properties creates a listing visible immediately on GET /, then PUT updates it and DELETE removes it (+ deletes temp uploaded file).
   - Anonymous POST /api/inquiries returns 201 { ok: true, id } (no IP/geo leaked); admin GET shows tracked address & silent IP location; PATCH updates status; DELETE cleans up.
   - Anonymous POST /api/appointments returns 201 { ok: true, id } (no IP/geo leaked); admin GET shows booked client & time slot; PATCH confirms; DELETE cleans up.
3. Commit all changes cleanly (confirming .env.local, node_modules/, and .next/ are excluded) and push main to GitHub.
4. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY across production, preview, and development in Vercel.
5. Deploy to Vercel production, wait for READY status, and run a final smoke test against the live URL (GET /, GET /admin/login, GET /api/properties, GET /api/appointments unauth 401, POST /api/auth/login -> GET /admin 200).
```
