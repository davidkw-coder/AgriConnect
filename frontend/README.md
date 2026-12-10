# AgriConnect Rwanda frontend

React, TypeScript and Vite frontend for the public marketplace and buyer, farmer, and administration workspaces.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, check types with `npx tsc -b`, or preview a production build with `npm run preview`.

Use the **All pages** link in the public, Buyer, Farmer, or Admin navigation to open the route directory. It links directly to the implemented marketplace pages and all three workspaces.

## Backend connection

The app uses Axios for API requests. For local development, start the backend on port `5000` and run the frontend with Vite; `/api` and `/uploads` are proxied to the backend. Copy `.env.example` to `.env` to configure `VITE_API_URL` when using a different API host. The API base URL should include `/api`.

Sign-in, role-protected workspaces, public product browsing, buyer inquiries, and farmer product, inquiry, and profile operations use the backend. Admin account management, listing enable/disable, and report status changes also use the backend. Admin farmer verification, categories, platform settings, and several analytics screens are still demonstrations because matching backend operations are not available. Profile-picture uploads are persisted; farm cover images are not.

## Public marketplace

- `/` — Marketplace home
- `/products` — Browse products
- `/products/fresh-tomatoes` — Product detail and inquiry entry point
- `/farmers/marie-uwase` — Public farmer storefront
- `/login`, `/register`, `/forgot-password` — Backend sign-in and account provisioning guidance; self-registration is disabled

## Farmer workspace

- `/farmer/dashboard` — Farmer overview
- `/farmer/products` — Manage products
- `/farmer/products/add` — Add or edit a product
- `/farmer/inquiries` — Review and respond to buyer inquiries
- `/farmer/performance` — Performance metrics and charts
- `/farmer/profile` — Edit the farm information and public profile preview

## Administration workspace

- `/admin/dashboard` — Platform overview and moderation activity
- `/admin/users` — Search, filter, provision accounts, and update account status
- `/admin/farmer-verification` — Review local farmer applications and documents
- `/admin/product-moderation` — Enable and disable marketplace listings
- `/admin/categories` — Create, edit, sort, show, hide, and remove marketplace categories
- `/admin/reports-safety` — Review, filter, resolve, and dismiss safety reports
- `/admin/settings` — Configure local platform, notification, and regional preferences

## Buyer inquiry and design system

- `/buyer/inquiries/new` — Send an inquiry about a marketplace product; inquiries appear in `/buyer/inquiries`
- `/design-system` — Interactive component, color, typography, and state showcase
- `/pages` — Central directory for all public pages and workspaces

The buyer and farmer workspaces require an authenticated account provisioned by an administrator. Draft products and buyer-side inquiry closing are not supported by the current API. Admin farmer verification, category management, platform settings, and analytics still use demonstration data; those screens do not persist changes to the backend.
