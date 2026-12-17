# RealtorMinhaz — Next.js Full-Stack Real Estate Platform

A modern **React + Next.js (App Router)** real estate website and **Admin Panel** built for **RealtorMinhaz** (`realtorminhaz`), the real estate business founded by Minhaz.

## Features

- **Public Website (`/`)**:
  - Twilight hero banner with interactive `Buy` / `Rent` / `Sell with Minhaz` search bar.
  - Dynamic Featured Properties grid powered by live server data (`data/properties.json`).
  - Category filtering, keyword search, budget filters, sorting, and `localStorage` Saved Properties shortlist.
  - Interactive Property Detail modal with inline tour booking and Mortgage Estimator integration.
  - Interactive Mortgage & Payment Calculator with SVG donut chart.
  - Direct Contact & Free Valuation form saving leads straight into the Admin inbox.
- **Protected Admin Panel (`/admin` & `/admin/login`)**:
  - Secure HMAC-signed `HttpOnly` cookie login.
  - **Add, Edit, and Delete Properties** (title, price, uploaded photo or URL, status, type, specs, amenities, featured toggle, full description).
  - Real image file upload (`POST /api/upload` saved in `data/uploads/`, served via `/api/uploads/[filename]`).
  - Every property added or updated in `/admin` appears immediately on the live home page (`/`).
  - **Client Inquiries Inbox** showing consultation & tour requests from visitors.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the public website, and `http://localhost:3000/admin` (or `/admin/login`) for the Admin Panel.

### Default Admin Credentials

- **Username:** `minhaz`
- **Password:** `minhaz123`

To change the admin login credentials or session secret, edit `.env.local`:

```env
ADMIN_USERNAME=minhaz
ADMIN_PASSWORD=your-secure-password
SESSION_SECRET=your-long-random-secret
```

## Production Build

```bash
npm run build
npm run start
```
