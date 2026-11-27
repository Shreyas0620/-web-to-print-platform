# Digital Heroes — Complete Project & Business Guide

> **Purpose of this Document:** A plain-language, end-to-end guide to the **Digital Heroes** web-to-print platform—explaining the business model, how every type of user uses the website, what happens behind the scenes in the database and server, and an honest status list of what is implemented, partially implemented, or not yet built.

---

## 1. Project Overview

### What is Digital Heroes?
**Digital Heroes** is a custom **web-to-print e-commerce and production management platform**. Instead of selling fixed, off-the-shelf items, it lets customers configure custom dimensions, materials, and quantities online, design or upload their own artwork, approve digital proofs, pay online, and track their job—while giving the print shop's staff a dedicated internal console to manage production and generate print-ready files.

### What Business Problem Does It Solve?
Traditional custom print shops lose time and money on:
1. **Manual Quoting:** Customers emailing back and forth to ask *"How much for 250 waterproof stickers at 80×80mm?"*
2. **SKU Bloat:** Having to create hundreds of separate product listings for every size/material combination.
3. **Unprintable Artwork:** Customers emailing low-resolution or poorly sized files without bleed/safe margins.
4. **Proof Confusion:** Losing track of which version of a proof a customer actually approved over email.
5. **Manual Race-Bib Layouts:** Typing hundreds of runner names and bib numbers onto templates by hand.

Digital Heroes solves all five by automating **instant pricing**, **parameter-driven products**, **print-area-constrained browser design**, **versioned proof approvals**, and **server-side 300 DPI PDF/PNG + CSV batch generation**.

### Products & Services Offered (Six Print Divisions)
1. **Labels & Stickers** — Custom die-cut vinyl stickers and industrial roll labels.
2. **Race & Event Numbers** — Tear-resistant Tyvek marathon bibs and cycling frame stickers (supports CSV variable-data merge).
3. **MTB Boards** — High-impact mountain bike handlebar number plates (supports CSV variable-data merge).
4. **Stamps** — Self-inking office stamps and heavy-duty packaging rocker stamps (600 DPI).
5. **Trophies** — Cast acrylic & walnut monolith trophies and anodized alloy podium plaques.
6. **Laser-Cut Work** — Precision laser-cut acrylic signage and industrial Mylar/stainless steel stencils.

### Target Customers
- **Small Businesses & Makers:** Coffee roasteries, breweries, product brands needing custom labels, packaging stamps, and signage.
- **Sports & Event Organizers:** Marathon directors, triathlon clubs, and MTB/enduro race organizers needing hundreds of personalized bibs and number plates.
- **Corporate & Design Teams:** Companies ordering bespoke awards/trophies and architectural signage.

### Business Model & How Revenue Is Earned
- **Purely Transactional (Per-Order), Not Subscription:** Customers do not pay a monthly fee. The business earns revenue on every custom print order placed.
- **Pricing Formula:** Base price + setup fee + (printed area in cm² × material rate × quantity) + finishing add-ons − automatic volume discount + tax (default `18% GST / VAT`, displayed inclusively to customers).
- **Repeat Revenue:** Saved designs and **One-Click Reorder** encourage repeat orders with freshly recalculated pricing.

---

## 2. Public Visitor Workflow

An unauthenticated visitor can explore the storefront without creating an account:

1. **Homepage (`/`):** Views the split-layout hero (*"Your Ideas. Our Craft. Print Without Limits."*), all 6 equal-weight division tiles, featured work gallery, 4-step workflow (*Configure → Design → Approve → Print*), an interactive **Live Price Calculator Preview**, and clearly labeled demo testimonials.
2. **Browse Catalogue (`/products` & `/products/[slug]`):** Filters products by any of the 6 divisions. On a product page, the visitor can test custom widths, heights, units (`mm`, `cm`, `in`), materials, orientations, quantities, and finishing options, seeing the price update live.
3. **Pricing Explanation (`/pricing`):** Views the transparent pricing formula and automatic volume discount tiers (`1–49: 0%`, `50–99: 5%`, `100–249: 10%`, `250–499: 15%`, `500+: 20%`).
4. **Work Portfolio (`/gallery` & `/gallery/[slug]`):** Inspects real-world job specs (dimensions, material, finish, run size) and can click **Configure Similar Product**.
5. **About & Contact (`/about`, `/contact`):** Learns about Digital Heroes or submits an inquiry via `/contact` (`POST /api/contact`, saved to `contact_submissions`).
6. **Order Tracking (`/track-order`):** Can check order status only if they provide **both** the exact Order Number and matching Billing Email (preventing unauthorized order snooping).
7. **Account Creation & Login (`/register`, `/login`, `/forgot-password`):** Can sign up, verify email, or log in.

---

## 3. Customer Workflow (Step by Step)

| Step | Customer Action | Frontend & Route | Backend API & Database |
| :--- | :--- | :--- | :--- |
| **1. Register & Login** | Signs up with name, email, password; verifies email; logs in. | `/register`, `/login`, `/auth/callback` | Supabase Auth creates user; DB trigger `handle_new_user()` inserts into `profiles` and assigns `customer` in `user_roles`. |
| **2. Profile Management** | Updates full name, company, phone. | `/dashboard/profile` | Server action updates permitted fields in `profiles` (cannot change `user_roles`). |
| **3. Configure Product** | Chooses dimensions, unit (`mm`/`cm`/`in`), material, orientation, quantity, finishing. | `/products/[slug]` (`ProductConfigurator`) | Instant client preview via `calculateOrderPricing`; draft saved in browser `sessionStorage`. |
| **4. Design in Browser** | Adds text, shapes, logos, templates; moves/resizes inside trim & safe zones; autosaves. | `/designer` (`FabricDesigner`) | `POST /api/designs` validates geometry (`validateCanvasGeometry`), hashes canvas JSON, and saves to `designs` + `design_versions`. |
| **5. Upload Artwork** | Uploads finished `PDF`, `SVG`, `AI`, or `PNG` (max 25 MB). | `/designer` (`ArtworkUploader`) | `POST /api/uploads/artwork` checks magic bytes, sanitizes SVGs against XSS, uploads to private `customer-artwork` bucket, records `uploaded_files`. |
| **6. CSV Variable Data** | Uploads `.csv` (e.g., `bib_number,name,category`, max 500 rows) for bibs/MTB plates. | `/designer` (`ArtworkUploader`) | `POST /api/csv-merge` parses CSV, blocks formula injection, validates required fields, writes `variable_data_jobs` + `variable_data_rows`. |
| **7. Checkout & Pay** | Enters billing/shipping details, picks Stripe Checkout (or Dev Test Mode if enabled). | `/checkout` | `POST /api/checkout` **recalculates exact price on server**, creates `orders`, `order_items`, `proofs` (v1), `invoices` (Xero-ready), `payments`, and returns Stripe URL. |
| **8. Payment Confirmation** | Completes Stripe Checkout and lands on confirmation page. | `/order-success` | Stripe calls `POST /api/webhooks/stripe`. Server verifies signature, checks idempotency, sets `payments.status = 'paid'`, moves `orders.status` to `PROOF`, emails customer via Resend. |
| **9. Review & Approve Proof** | Zooms Proof v1, either clicks **Approve Proof for Print** or **Request Changes** with notes. | `/dashboard/proofs`, `/dashboard/orders/[id]` | `POST /api/orders/[id]/proofs/[proofId]/decision` updates `proofs.status`, logs immutable `proof_approvals` (and `proof_revision_requests` if changes requested), emails customer. |
| **10. Track, Invoices & Reorder** | Tracks 6 pipeline stages, views tax invoices, edits saved designs, or clicks **Reorder**. | `/dashboard/orders`, `/dashboard/invoices`, `/dashboard/designs/[id]` | `POST /api/orders/[id]/reorder` revalidates product/material availability, **recalculates current pricing**, and creates a new order + payment session. |

---

## 4. Administrator Workflow

Administrators access a dedicated dark-themed **Production Console** (`/admin/*`), separated from the light Customer Portal (`/dashboard/*`) and protected by `middleware.ts` + `requireAdminSession()`. Dual-role accounts (holding both `admin` and `customer`) are automatically routed to `/admin` on login and have a **Switch to Customer View / Switch to Admin Console** button.

1. **Admin Overview (`/admin`):** Views total orders, paid revenue, pending proofs, orders in production, completed orders, and recent jobs.
2. **Order & Archive Management (`/admin/orders`, `/admin/orders/[id]`):** Searches by order number, filters by pipeline stage, sees whether production files are **Locked** or **Unlocked**, and opens full order controls.
3. **Production Pipeline (`/admin/production`):** 6-column board (`QUOTE → ORDER → ARTWORK → PROOF → PRODUCTION → COMPLETED`). Advancing an order (`POST /api/admin/orders/[id]/transition`) enforces `validateOrderTransition()`, which **blocks `PRODUCTION` unless payment is `paid` AND the latest proof is `approved`**.
4. **Proof Versioning (`/admin/proofs`, `/admin/orders/[id]`):** Clicks **Issue Revised Proof** (`POST /api/admin/orders/[id]/proofs`) to supersede prior proofs, create `v2`, `v3`, etc., and email the customer.
5. **300 DPI PDF/PNG & CSV Batch ZIP Generation (`/admin/orders/[id]`):** Once proof is approved, clicks **Generate 300 DPI PDF & PNG** (`POST /api/admin/orders/[id]/generate-production`). The server renders a bleed-accurate PDF with crop marks (`pdf-lib`), a high-res PNG (`sharp`), and—if a CSV job is linked—a consolidated ZIP of per-row PDFs (`archiver` + `fitTextToBox` shrink-to-fit), storing all outputs in the private `production-files` bucket.
6. **Secure Production File Downloads (`/admin/files`, `/admin/orders/[id]`):** Downloads files via `GET /api/admin/production-files/[fileId]/download`, which verifies admin role, logs the download in `audit_logs`, and redirects to a 60-second signed URL.
7. **Products, Customers, Templates, Analytics & Settings:**
   - `/admin/products` & `/admin/products/new`: View products and create new parameter-driven products (`POST /api/admin/products`).
   - `/admin/customers` & `/admin/customers/[id]`: Search/view customer profiles and order history (never exposes password hashes).
   - `/admin/templates`: Inspect designer templates.
   - `/admin/analytics`: View paid revenue, average order value (AOV), division performance, and export a Xero-ready CSV (`GET /api/admin/analytics/export`).
   - `/admin/settings`: Update currency (`code`, `symbol`, `locale`) and tax (`label`, `rate`) in `business_settings`.

---

## 5. Complete Order Lifecycle

```text
QUOTE ──► ORDER ──► ARTWORK ──► PROOF ──► PRODUCTION ──► COMPLETED
```

1. **QUOTE:** Live price calculation on `/products/[slug]` or `/`.
2. **ORDER:** Created at `/checkout` (`payment_status = 'pending'`), along with `order_items`, `invoices`, and initial `proofs` v1.
3. **ARTWORK:** Attached from Fabric.js `designs`, uploaded `uploaded_files`, or `variable_data_jobs`. (Admin can also transition `ORDER → ARTWORK → PROOF` if artwork is submitted/revised offline.)
4. **PROOF:** Entered automatically once Stripe webhook confirms payment (`payment_status = 'paid'`). Customer reviews `v1` (or `v2`, `v3`) and either requests revisions or **approves**.
5. **PRODUCTION:** **Strictly gated.** Can only be entered when `payment_status === 'paid'` AND `latestProofStatus === 'approved'`. Admin generates 300 DPI PDF/PNG/ZIP production files.
6. **COMPLETED:** Admin marks job complete after printing/fabrication and dispatch; order remains searchable in `/admin/orders`.

---

## 6. Database & Technical Architecture

### Database Schema (28 Tables in `supabase/migrations/0001_initial_schema.sql`)
- **Identity & Access:** `profiles`, `user_roles`, `audit_logs`, `notifications`
- **Catalog:** `divisions`, `products`, `product_materials`, `product_pricing_rules`, `product_templates`, `gallery_items`, `business_settings`, `contact_submissions`
- **Artwork & Variable Data:** `designs`, `design_versions`, `design_assets`, `uploaded_files`, `variable_data_jobs`, `variable_data_rows`
- **Orders, Payments & Proofs:** `orders`, `order_items`, `order_status_history`, `payments`, `proofs`, `proof_approvals`, `proof_revision_requests`, `invoices`
- **Production:** `production_jobs`, `production_files`

### Storage Buckets (`0002_rls_and_storage.sql`)
- `public-assets` (public read): Product and gallery imagery.
- `customer-artwork` (private): Customer uploads (`PDF`, `SVG`, `AI`, `PNG`, `CSV`) scoped by `{user_id}/`.
- `proofs` (private): Customer proof assets.
- `production-files` (private, **admin-only**): Final 300 DPI PDFs, PNGs, and CSV batch ZIPs.

### Security & Grants (`0002_rls_and_storage.sql` & `0004_grants_and_permissions.sql`)
- Explicit PostgreSQL `GRANT` privileges for `anon`, `authenticated`, and `service_role`, paired with Row Level Security (RLS) enabled on all 28 tables.
- `STRIPE` secrets (`PAYMENT_PROVIDER_SECRET`, `PAYMENT_WEBHOOK_SECRET`), `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `ADMIN_BOOTSTRAP_SECRET` are strictly server-only.

---

## 7. Role-Based Permissions

| Capability | Public Visitor | Customer | Administrator |
| :--- | :---: | :---: | :---: |
| Browse divisions, products, gallery, pricing | ✅ | ✅ | ✅ |
| Use live price calculator & submit contact form | ✅ | ✅ | ✅ |
| Save designs, upload artwork, checkout & pay | ❌ | ✅ | ✅ |
| View own orders, proofs, invoices & reorder | ❌ | ✅ (own only) | ✅ |
| View other customers' orders or designs | ❌ | ❌ | ✅ |
| Access `/admin/*` & advance production pipeline | ❌ | ❌ | ✅ |
| Generate/download 300 DPI `production-files` | ❌ | ❌ | ✅ |
| Self-promote to `admin` via profile | ❌ | ❌ | ❌ |

---

## 8. Real-World Examples

### Example 1: Customer Ordering Custom Stickers
1. A coffee brand visits `/products?division=labels-stickers` and opens **Custom Die-Cut Vinyl Stickers**.
2. They enter `80 × 80 mm`, pick **White Cast Vinyl**, set quantity to `250`, and select **Matte UV Lamination**. The configurator automatically applies the **15% volume discount** and shows the 18% GST-inclusive total.
3. They click **Design in Browser**, add their logo and text inside the dashed safe-area box, and click **Continue**.
4. At `/checkout`, the server recalculates the exact total, creates order `DH-...` + Proof `v1`, and opens Stripe Checkout.
5. After Stripe's webhook marks the order paid, the customer approves Proof `v1` in `/dashboard/proofs`—unlocking production.

### Example 2: Customer Ordering Race Bibs with CSV Data
1. A marathon organizer selects **Tyvek Marathon Race Bibs** (`210 × 150 mm`, qty `500`, **20% volume discount**).
2. In `/designer`, they apply the **City Marathon Bib — Classic** template (containing `{{bib_number}}`, `{{name}}`, `{{category}}` placeholders) and upload their `runners.csv` via the **CSV Variable-Data Merge** card.
3. `POST /api/csv-merge` validates all rows, strips any Excel formula injection (`=`, `+`, `-`, `@`), and stores the batch in `variable_data_jobs`.
4. After checkout and proof approval, the admin clicks **Generate 300 DPI PDF & PNG**, which also generates a consolidated `.zip` containing one shrink-to-fit PDF per runner.

### Example 3: Administrator Managing an Order from Payment to Production
1. Admin signs in at `/login` and is automatically routed to `/admin`.
2. They open an order in `/admin/orders/[id]` where `payment_status` is `paid` and Proof `v1` is `revision_requested` (customer asked for larger text).
3. Trying to move the order to `PRODUCTION` is **blocked** (`409 Conflict`) because the proof is not approved.
4. Admin clicks **Issue Revised Proof** (`v2`), customer approves `v2` in their portal, and then Admin clicks **Generate 300 DPI PDF & PNG** and **Advance Pipeline → PRODUCTION → COMPLETED**.

---

## 9. Missing Features & Improvements

1. **Product Edit / Deactivate UI (`/admin/products/[id]`):** Admins can list and create products (`/admin/products/new`), but there is no UI yet to edit existing product dimensions, materials, or toggle active/inactive status.
2. **Manual CSV Column-Mapping UI:** `/api/csv-merge` accepts `columnMapping`, but [artwork-uploader.tsx](file:///f:/PRD/src/components/designer/artwork-uploader.tsx) does not yet provide dropdowns to map arbitrary CSV headers to template placeholders (it expects matching names like `bib_number`, `name`, `category`).
3. **In-App Notification Bell:** The `notifications` table exists in PostgreSQL and Resend emails work, but there is no notification bell UI in the header.
4. **Admin Custom Proof File Upload:** Issuing `v2`/`v3` proofs in `/admin/orders/[id]` records admin notes and creates a new version, but does not yet have a file-upload input to attach a custom proof image to the `proofs` bucket.
5. **Production Deployment & E2E Verification:** Unit tests (`vitest run`: 13/13) and `next build` pass locally, while live Vercel deployment, live Stripe webhook delivery, and Playwright E2E runs against a live DB remain to be executed after Vercel deployment.

---

## 10. Visual Diagrams, Website Guide & Glossary

### Complete Platform Workflow Diagram
```mermaid
flowchart LR
  A[Public Visitor] --> B[Configure Product & Live Price]
  B --> C{Artwork Path}
  C -->|Browser Studio| D[Fabric.js Designer]
  C -->|Upload File| E[PDF / SVG / AI / PNG]
  C -->|Bulk Race Job| F[CSV Variable-Data Merge]
  D & E & F --> G[Server-Recalculated Checkout]
  G --> H[Stripe Checkout]
  H -->|Verified Webhook| I[Proof v1 Ready]
  I -->|Request Changes| J[Admin Issues Proof v2+]
  J --> I
  I -->|Customer Approves| K[Production Unlocked]
  K --> L[Server 300 DPI PDF / PNG / ZIP]
  L --> M[COMPLETED & Reorderable]
```

### Customer Journey Diagram
```mermaid
flowchart TD
  C1[Register / Login] --> C2[Configure Specs]
  C2 --> C3[Design or Upload Artwork]
  C3 --> C4[Checkout & Stripe Pay]
  C4 --> C5[Review Proof in /dashboard/proofs]
  C5 -->|Approve| C6[Track Production]
  C5 -->|Request Changes| C5
  C6 --> C7[Download Invoice / One-Click Reorder]
```

### Administrator Journey Diagram
```mermaid
flowchart TD
  A1[Login -> Auto-Redirect to /admin] --> A2[Monitor KPIs & Orders]
  A2 --> A3{Proof Approved & Paid?}
  A3 -->|No| A4[Issue Revised Proof v2+]
  A3 -->|Yes| A5[Generate 300 DPI PDF/PNG/ZIP]
  A5 --> A6[Download via 60s Signed URL]
  A6 --> A7[Advance PRODUCTION -> COMPLETED]
```

### Page-by-Page Website Guide
- **Public:** `/` (Homepage), `/products` (Catalogue), `/products/[slug]` (Configurator), `/gallery` & `/gallery/[slug]` (Portfolio), `/pricing` (Formula & Tiers), `/about`, `/contact`, `/track-order`, `/designer` (Canvas Studio), `/checkout`, `/order-success`, `/login`, `/register`, `/forgot-password`, `/reset-password`.
- **Customer Portal (`/dashboard`):** `/dashboard` (KPIs), `/dashboard/orders`, `/dashboard/orders/[id]`, `/dashboard/designs`, `/dashboard/designs/[id]`, `/dashboard/proofs`, `/dashboard/invoices`, `/dashboard/profile`.
- **Admin Console (`/admin`):** `/admin` (KPIs), `/admin/orders`, `/admin/orders/[id]`, `/admin/production`, `/admin/proofs`, `/admin/files`, `/admin/products`, `/admin/products/new`, `/admin/customers`, `/admin/customers/[id]`, `/admin/templates`, `/admin/analytics`, `/admin/settings`.

### Glossary
- **Bleed:** Extra margin (`e.g. 3mm`) outside the trim line so printed colors reach the edge after cutting.
- **Safe Margin:** Inner boundary (`e.g. 5mm`) keeping text/logos away from being clipped during trimming.
- **RLS (Row Level Security):** PostgreSQL database rules ensuring users can only read/write rows they own.
- **Idempotency:** Ensuring a repeated payment webhook from Stripe never marks an order paid twice or creates duplicate records.
- **Proof Gate:** The rule that production files cannot be generated or downloaded until the customer explicitly approves the active proof version.

### Feature Status Matrix
- **Implemented & Verified (Code + Build + Unit Tests):** 6 divisions & parameter-driven catalog, decimal-safe pricing engine + volume discounts, Fabric.js designer with print-area clamping + autosave, magic-byte file upload + SVG sanitization, CSV merge + formula-injection protection, server-recalculated checkout + Stripe webhook verification/idempotency, versioned proof approvals + immutable logs, server-side 300 DPI PDF/PNG/ZIP generation, one-click reorder, role-separated `/admin` & `/dashboard` portals with dual-role switcher, Xero-ready CSV export, and PostgreSQL RLS + GRANTs.
- **Partially Implemented:** Admin product management (create + list work; edit/deactivate UI missing), CSV merge (backend mapping works; manual column-mapping UI missing), proof revisions (v2+ notes work; admin proof image upload input missing), notifications (DB + Resend emails work; header bell UI missing).
- **Pending External Action:** Live Vercel deployment + Playwright E2E run against deployed URL.
