# Sales Module

Stripe-based sales tracker for Dear Frank. Handles product catalog, checkout, order tracking, and webhook integration.

## Architecture

- **types.ts** — Shared types for sales, orders, products
- **stripe-client.ts** — Lazy-init Stripe client factory with stub implementation
- **checkout.ts** — Create checkout sessions (TODO: swap in real Stripe API)
- **webhooks.ts** — Handle Stripe webhook events (TODO: add signature verification)
- **queries.ts** — Database queries for sales analytics
- **index.ts** — Barrel export

## Setup

### Environment Variables

Add to `.env.local`:

```bash
# Stripe API keys
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Optional: Stripe API version (defaults to latest)
STRIPE_API_VERSION=2024-12-15.acacia
```

Get these from [Stripe Dashboard](https://dashboard.stripe.com):
- **Secret Key**: Settings → API keys → Secret key
- **Publishable Key**: Settings → API keys → Publishable key
- **Webhook Secret**: Developers → Webhooks → Click endpoint → Signing secret

### Database Migration

Run migration to create tables:

```bash
npm run db:migrate
```

This creates:
- `products` — product catalog
- `orders` — payment intents
- `order_items` — order line items

See `supabase/migrations/004_sales.sql` for schema details.

## Usage

### Products

```typescript
import { getAllProducts, getProductById } from "@/lib/sales";

const products = await getAllProducts();
const product = await getProductById(productId);
```

### Checkout

```typescript
import { createCheckoutSession } from "@/lib/sales";

const result = await createCheckoutSession({
  productIds: ["uuid1", "uuid2"],
  utm: {
    source: "instagram",
    medium: "social",
    campaign: "memorial_day",
  },
  customerEmail: "customer@example.com",
  referrerPath: "/blog/grief-support",
});

if (result.status === "error") {
  console.error(result.error);
} else {
  // Redirect to result.url
}
```

### Webhooks

```typescript
import { handleStripeWebhook } from "@/lib/sales";

const result = await handleStripeWebhook(signature, rawBody);
```

### Analytics

```typescript
import {
  getSalesSummary,
  getRecentOrders,
  getRevenueByChannel,
  getTopProducts,
} from "@/lib/sales";

const summary = await getSalesSummary({
  from: "2026-04-01T00:00:00Z",
  to: "2026-04-30T23:59:59Z",
});

const orders = await getRecentOrders(10);
const channels = await getRevenueByChannel(range);
const topProducts = await getTopProducts(range, 5);
```

## TODO / Live Integration

1. **Install Stripe package** (already in package.json):
   ```bash
   npm install stripe
   ```

2. **Update `stripe-client.ts`**:
   - Import real Stripe client
   - Replace placeholder with actual initialization
   - Remove `_isPlaceholder` checks

3. **Update `checkout.ts`**:
   - Call `stripe.checkout.sessions.create()`
   - Set proper success/cancel URLs
   - Use metadata for UTM tracking

4. **Update `webhooks.ts`**:
   - Add signature verification with `stripe.webhooks.constructEvent()`
   - Handle idempotency
   - Implement more event types (refunds, disputes, etc.)

5. **API Routes**:
   - Wire up `/api/sales/checkout`
   - Wire up `/api/sales/webhook` to Stripe endpoint
   - Add rate limiting and CORS as needed

6. **Testing**:
   - Use Stripe test mode keys initially
   - Verify webhook delivery via Stripe Dashboard
   - Test with Stripe CLI: `stripe listen --forward-to localhost:3000/api/sales/webhook`

## Database Schema

### products
- `id` (UUID, PK)
- `stripe_product_id` (text, nullable, unique)
- `name` (text)
- `slug` (text, unique)
- `description` (text, nullable)
- `price_cents` (int)
- `currency` (text, default 'gbp')
- `product_type` ('digital' | 'physical' | 'subscription')
- `is_active` (bool)
- `created_at`, `updated_at` (timestamps)

### orders
- `id` (UUID, PK)
- `stripe_session_id` (text, nullable, unique)
- `stripe_payment_intent_id` (text, nullable)
- `customer_email` (text)
- `customer_name` (text, nullable)
- `amount_total_cents` (int)
- `currency` (text, default 'gbp')
- `status` ('pending' | 'paid' | 'refunded' | 'failed')
- `utm_source`, `utm_medium`, `utm_campaign` (text, nullable)
- `referrer_path` (text, nullable)
- `created_at` (timestamp)
- `paid_at` (timestamp, nullable)

### order_items
- `id` (UUID, PK)
- `order_id` (UUID, FK → orders)
- `product_id` (UUID, FK → products)
- `quantity` (int)
- `unit_price_cents` (int)
- `subtotal_cents` (int)
- `created_at` (timestamp)
