# Phase 4 Quick Start Guide

## Setup (5 minutes)

### 1. Database Migration
```bash
npm run db:migrate
```

This creates:
- `products` table (3 seed products included)
- `orders` table (with Stripe integration columns)
- `order_items` table (line items)

### 2. Environment Variables
Add to `.env.local`:
```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Get from [Stripe Dashboard](https://dashboard.stripe.com/apikeys):
- Secret Key: Settings → API keys
- Publishable Key: Settings → API keys
- Webhook Secret: Developers → Webhooks → [your endpoint] → Copy signing secret

### 3. View Dashboard
Navigate to http://localhost:3000/sales in dev mode:
- See revenue summary (will be 0 until live orders exist)
- View recent orders table (empty until webhooks connected)
- Browse revenue by channel, top products

## Managing Products

Visit http://localhost:3000/sales/products:
- **Create** — Click "Create product" button, fill form, save
- **Edit** — Click "Edit" on any product row
- **Toggle active** — Click "Active"/"Inactive" button to toggle

Products can be:
- Digital (keepsakes, guides, SVGs)
- Physical (prints, portraits, merchandise)
- Subscription (monthly memberships)

## Live Stripe Integration TODOs

See `PHASE4_IMPLEMENTATION.md` for full details. Quick order:

1. **Install package** (already in package.json):
   ```bash
   npm install  # stripe@^17.3.0 is already listed
   ```

2. **Update Stripe client** (`src/lib/sales/stripe-client.ts`):
   - Uncomment: `import Stripe from 'stripe'`
   - Replace placeholder with: `new Stripe(STRIPE_SECRET_KEY, ...)`

3. **Update checkout** (`src/lib/sales/checkout.ts`):
   - Use `stripe.checkout.sessions.create()` instead of placeholder URL
   - Set success_url, cancel_url

4. **Update webhooks** (`src/lib/sales/webhooks.ts`):
   - Use `stripe.webhooks.constructEvent()` for signature verification

5. **Configure webhook endpoint**:
   ```
   https://your-domain.com/api/sales/webhook
   ```

## API Endpoints

### Checkout
```
POST /api/sales/checkout
Body: {
  productIds: ["uuid1", "uuid2"],
  customerEmail?: "customer@example.com",
  utm?: { source: "instagram", campaign: "memorial_day" },
  referrerPath?: "/blog/grief-support"
}
Response: { url: "stripe-checkout-url", orderId: "uuid", status: "pending" }
```

### Webhooks
```
POST /api/sales/webhook
Headers: { stripe-signature: "..." }
Body: [raw Stripe webhook JSON]
```

### Sales Data
```
GET /api/sales/summary?from=2026-04-01&to=2026-04-30
Response: {
  summary: { totalRevenueCents, orderCount, averageOrderValueCents, conversionRate },
  recentOrders: [...],
  revenueByChannel: [...],
  topProducts: [...]
}
```

### Products
```
GET /api/products
POST /api/products { name, slug, description, price_cents, product_type, is_active }
PATCH /api/products/[id] { ...updated fields }
DELETE /api/products/[id]
```

## Key Files

| File | Purpose |
|------|---------|
| `supabase/migrations/004_sales.sql` | Database schema |
| `src/lib/sales/` | Sales module (7 files) |
| `src/app/api/sales/` | Sales API routes (3 files) |
| `src/app/api/products/` | Product API routes (2 files) |
| `src/app/sales/page.tsx` | Main dashboard |
| `src/app/sales/products/page.tsx` | Product management |
| `src/lib/db/types.ts` | Product/Order types (appended) |
| `src/lib/utils.ts` | formatCurrency() utility |

## Testing Checklist

- [ ] Database migration runs without errors
- [ ] `/sales` page loads and shows empty summary
- [ ] `/sales/products` page loads with 3 seed products
- [ ] Create new product via UI
- [ ] Edit product (change name/price)
- [ ] Toggle product active/inactive
- [ ] TypeScript: `npx tsc --noEmit` returns clean
- [ ] All new files are in expected locations

## Troubleshooting

**"STRIPE_SECRET_KEY not configured" error**:
- Add to `.env.local`
- Restart dev server

**Products table doesn't exist**:
- Run `npm run db:migrate`
- Check Supabase DB for schema

**API returns 500 errors**:
- Check browser console for errors
- Check server logs in terminal
- Verify env vars are set

**Webhook signature verification fails**:
- This is expected until real Stripe integration (TODO marked)
- Webhooks are stubbed for now

## Next Phase Ideas

After Stripe live integration:
- [ ] Checkout page at `/checkout/[orderId]`
- [ ] Success page with download links
- [ ] Email receipts on payment
- [ ] Refund UI in dashboard
- [ ] Subscription management
- [ ] Customer portal
- [ ] Revenue reporting (MRR, churn, LTV)

## Support

- Full implementation details: `PHASE4_IMPLEMENTATION.md`
- Sales module README: `src/lib/sales/README.md`
- Type definitions: `src/lib/db/types.ts`
- Database schema: `supabase/migrations/004_sales.sql`
