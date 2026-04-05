# Phase 4: Stripe Sales Tracker — Implementation Summary

## Completed Tasks

### 1. Database Migration (004_sales.sql)
**Location**: `supabase/migrations/004_sales.sql`

Created three new tables with proper schema:
- **products** — product catalog with Stripe integration hooks
  - Columns: id, stripe_product_id, name, slug, description, price_cents, currency, product_type, is_active, created_at, updated_at
  - Constraints: unique(slug), unique(stripe_product_id), check(product_type in ...)
  - Indexes: products_slug

- **orders** — payment intent tracking
  - Columns: id, stripe_session_id, stripe_payment_intent_id, customer_email, customer_name, amount_total_cents, currency, status, utm_source, utm_medium, utm_campaign, referrer_path, created_at, paid_at
  - Constraints: unique(stripe_session_id), check(status in ...)
  - Indexes: orders_created_at, orders_status, orders_stripe_session_id, orders_utm

- **order_items** — line items per order
  - Columns: id, order_id, product_id, quantity, unit_price_cents, subtotal_cents, created_at
  - Constraints: FK references
  - Indexes: order_items_order_id, order_items_product_id

Seeded 3 placeholder products:
- Memorial Keepsake Box (£29)
- Grief Journey Guide PDF (£9)
- Custom Pet Portrait (£49)

### 2. Types (src/lib/db/types.ts)
Updated existing types file (DO NOT touch other types) with Phase 4 additions:
- `ProductType` union type
- `OrderStatus` union type
- `Product` interface
- `Order` interface
- `OrderItem` interface

### 3. Sales Module (src/lib/sales/)

#### types.ts
Defines all sales-specific types:
- `SalesSummary` — revenue, order count, AOV, conversion rate
- `RevenueByChannel` — UTM source/campaign breakdown
- `ConversionMetrics` — visitor to customer conversion
- `TopProduct` — product with sales metrics
- `CheckoutSessionResult` — checkout response envelope
- `WebhookEvent` — Stripe webhook shape

#### stripe-client.ts
Lazy-initialized Stripe client factory with stub implementation:
- `getStripeClient()` — factory that checks for STRIPE_SECRET_KEY env var
- `isStripeConfigured()` — returns true if all 3 Stripe env vars set
- `getStripePublishableKey()` — safe to expose to client
- Clear TODOs marking where to swap in real Stripe after npm package install
- Uses try/catch pattern for future dynamic import

#### checkout.ts
Create checkout session with order creation:
- `createCheckoutSession()` — takes products, UTM params, customer email, referrer
- Creates pending order row in DB with order_items
- Returns placeholder URL + order ID (TODO: swap to real Stripe Checkout API)
- Handles product lookup, calculation of totals, error cases

#### webhooks.ts
Stripe webhook event handler (stub):
- `handleStripeWebhook()` — signature, rawBody params
- Handles two event types:
  - `checkout.session.completed` — marks order as paid
  - `payment_intent.payment_failed` — marks order as failed
- Clear TODOs for signature verification with real Stripe once installed
- Returns status envelope for logging

#### queries.ts
Database queries for sales analytics:
- `getSalesSummary(range)` — total revenue, order count, AOV
- `getRecentOrders(limit)` — last N paid orders with items + products
- `getRevenueByChannel(range)` — group by utm_source + utm_campaign
- `getTopProducts(range, limit)` — top selling products by revenue
- `getAllProducts()` — product catalog for management page
- `getProductById(id)` — single product lookup
- All queries filter on paid orders, handle group-by aggregations, return typed results

#### index.ts
Barrel export of all sales module exports

#### README.md
Comprehensive setup guide:
- Environment variables needed (STRIPE_SECRET_KEY, etc.)
- Database migration instructions
- Usage examples for each module
- Live integration TODOs with step-by-step instructions
- Complete schema documentation

### 4. API Routes

#### POST /api/sales/checkout
Location: `src/app/api/sales/checkout/route.ts`
- Accepts productIds, utm params, customerEmail, referrerPath
- Validates input
- Calls checkout module
- Returns checkout result or error

#### POST /api/sales/webhook
Location: `src/app/api/sales/webhook/route.ts`
- Accepts Stripe webhook signature in headers
- Reads raw body for verification
- Calls webhook handler
- Returns status envelope

#### GET /api/sales/summary
Location: `src/app/api/sales/summary/route.ts`
- Optional from/to date params (defaults to current month)
- Fetches summary, recent orders, revenue by channel, top products in parallel
- Returns all dashboard data as single JSON response

#### GET /api/products
Location: `src/app/api/products/route.ts`
- Returns all products
- Also handles POST to create new product
- Validates required fields (name, slug, price_cents, product_type)
- Returns created product with 201 status

#### PATCH/DELETE /api/products/[id]
Location: `src/app/api/products/[id]/route.ts`
- PATCH: update is_active, name, slug, description, price, product_type, stripe_product_id
- DELETE: remove product entirely
- Both return product object or error

### 5. Dashboard Pages

#### /sales (Main Dashboard)
Location: `src/app/sales/page.tsx`
Server-rendered (force-dynamic) with:
- **Summary cards** (4 columns):
  - Total revenue this month
  - Order count
  - Average order value
  - Conversion rate (placeholder — needs analytics integration)

- **Recent orders table** (last 10):
  - Date, customer, products, amount, UTM attribution
  - Shows customer name/email, product names with quantities
  - Links back to products

- **Two-column section**:
  - Revenue by channel (utm_source/campaign breakdown)
  - Top products (by revenue)

- **Styling**: Dear Frank palette (ink, paper, warmth, sage, rust, muted), font-serif headings, matches existing pages
- **Link to manage products** in header

#### /sales/products (Product Management)
Location: `src/app/sales/products/page.tsx`
Client-rendered with full CRUD:
- **Products table** showing:
  - Name + description
  - Slug (monospace)
  - Product type badge
  - Price in GBP
  - Active/inactive toggle (button click to flip)
  - Edit button

- **Create product button** opens modal form
- **Edit product button** pre-fills modal with existing data
- **Modal form** with fields:
  - Name (text)
  - Slug (text, monospace)
  - Description (textarea, optional)
  - Price in pounds (number)
  - Product type (select: digital/physical/subscription)

- **State management**:
  - Load products on mount
  - Save (POST or PATCH) with validation
  - Refresh list after save
  - Toggle active status inline (no modal)

### 6. Utilities

#### formatCurrency(cents, currency) — src/lib/utils.ts
New utility function added (no changes to existing utils):
- Converts integer cents to formatted string
- Returns "£X.XX" for GBP
- Handles other currencies by code

## TODOs Remaining

### High Priority (Live Stripe Integration)

1. **Install Stripe npm package** (already in package.json, just needs `npm install`):
   ```bash
   npm install
   ```

2. **Update `src/lib/sales/stripe-client.ts`**:
   - Replace placeholder with real Stripe client import
   - Use `new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-12-15.acacia' })`
   - Remove `_isPlaceholder` checks
   - Export properly typed Stripe instance

3. **Update `src/lib/sales/checkout.ts`**:
   - Replace placeholder checkout URL with real Stripe Checkout API call
   - Set proper success_url and cancel_url
   - Add metadata for utm_source, utm_medium, utm_campaign, referrer_path
   - Wire up line_items from products
   - Return session.url instead of placeholder

4. **Update `src/lib/sales/webhooks.ts`**:
   - Add signature verification with `stripe.webhooks.constructEvent()`
   - Implement idempotency (check if already processed)
   - Handle additional event types:
     - `charge.refunded` — process refunds
     - `invoice.payment_failed` — handle subscription failures
     - `dispute.created` — log chargebacks
   - Add retry logic for failed updates

5. **Configure Stripe webhook endpoint**:
   - Set endpoint to `https://your-domain.com/api/sales/webhook`
   - Add webhook event subscriptions in Stripe Dashboard
   - Copy webhook signing secret to STRIPE_WEBHOOK_SECRET env var

### Medium Priority (Feature Completeness)

6. **Checkout page UI** (at /checkout/[orderId]):
   - Display order summary
   - Show total, items list
   - Placeholder for embedded Stripe payment element
   - Redirect to success page on payment

7. **Success/cancel pages**:
   - `/checkout/success/[orderId]` — confirm payment, show download links for digital products
   - `/checkout/cancel/[orderId]` — show retry option

8. **Conversion analytics integration**:
   - Link web analytics events to orders
   - Calculate conversion_rate = paid_orders / unique_visitors
   - Update `ConversionMetrics` queries

9. **Refund handling**:
   - Add UI to admin dashboard for manual refunds
   - Call `stripe.refunds.create()`
   - Update order status to "refunded"

10. **Subscription products**:
    - Implement recurring billing logic
    - Handle `customer.subscription.updated` webhooks
    - Add subscription management page

### Low Priority (Polish)

11. **Email receipts**:
    - Send confirmation email on order.paid
    - Include product links/download URLs
    - Add to queue with templating system

12. **Stripe product sync**:
    - Bi-directional sync with Stripe Products API
    - Auto-create Stripe product on product creation
    - Auto-update stripe_product_id

13. **Analytics dashboards**:
    - Customer LTV tracking
    - Product profitability
    - Channel attribution over time
    - Cohort analysis

14. **Testing**:
    - Add unit tests for checkout, webhook handling
    - E2E tests with Stripe test mode
    - Load test analytics queries

## File Inventory

### Created Files (17 total)

**Database**:
- `supabase/migrations/004_sales.sql`

**Sales Module** (7 files):
- `src/lib/sales/types.ts`
- `src/lib/sales/stripe-client.ts`
- `src/lib/sales/checkout.ts`
- `src/lib/sales/webhooks.ts`
- `src/lib/sales/queries.ts`
- `src/lib/sales/index.ts`
- `src/lib/sales/README.md`

**API Routes** (5 files):
- `src/app/api/sales/checkout/route.ts`
- `src/app/api/sales/webhook/route.ts`
- `src/app/api/sales/summary/route.ts`
- `src/app/api/products/route.ts`
- `src/app/api/products/[id]/route.ts`

**Pages** (2 files):
- `src/app/sales/page.tsx` (replaced placeholder)
- `src/app/sales/products/page.tsx`

### Modified Files (2)
- `src/lib/db/types.ts` — appended Product, Order, OrderItem types
- `src/lib/utils.ts` — added formatCurrency() utility

## TypeScript Status

✓ Clean build with `npx tsc --noEmit`
✓ All strict mode requirements met
✓ No unresolved types
✓ All exports properly typed

## Database Ready

Migration creates all tables with:
- Proper foreign key constraints
- Indexes on common query paths
- Check constraints on enums
- Defaults for timestamps and currency
- 3 seed products for testing

**Run migration with**: `npm run db:migrate`

## Environment Variables Needed

Add to `.env.local`:
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Get from [Stripe Dashboard](https://dashboard.stripe.com):
- Settings → API keys → Secret key
- Settings → API keys → Publishable key
- Developers → Webhooks → [endpoint] → Signing secret

## Next Steps

1. Run database migration: `npm run db:migrate`
2. Add Stripe env vars to `.env.local`
3. Implement TODOs in order (install stripe, update stripe-client.ts, etc.)
4. Test with Stripe CLI: `stripe listen --forward-to localhost:3000/api/sales/webhook`
5. Build checkout UI page
6. Test full payment flow in Stripe test mode

## Architecture Notes

- All stripe config is lazy-initialized to prevent errors at boot if keys aren't set
- Checkout creates pending order immediately, status updated by webhook
- Order items capture product prices at purchase time (allows product price changes)
- UTM tracking captured at checkout (not from runtime — enables accurate attribution)
- Queries use indexed fields for scalability
- All currency stored as integer cents (prevents floating point errors)
- No Stripe package imported yet (all TODOs marked clearly)
