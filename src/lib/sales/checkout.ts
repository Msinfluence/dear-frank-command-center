// Checkout session creation
// TODO: Implement real Stripe checkout once Stripe is configured

import { getServerClient } from "@/lib/db/client";
import type { CheckoutSessionResult } from "./types";

interface CheckoutParams {
  productIds: string[];
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
  };
  customerEmail?: string;
  referrerPath?: string;
}

/**
 * Create a checkout session for the given products.
 *
 * TODO: Once Stripe is set up:
 * 1. Use Stripe Checkout API to create a session
 * 2. Set success_url and cancel_url
 * 3. Add metadata for utm_source, utm_medium, utm_campaign, referrer_path
 * 4. Return the Stripe checkout URL
 *
 * For now, this creates a pending order row and returns a placeholder URL.
 *
 * @param productIds - Array of product IDs to add to the order
 * @param utm - UTM tracking parameters
 * @param customerEmail - Optional email address for the customer
 * @param referrerPath - Optional referrer path
 * @returns Checkout session result with URL and order ID
 */
export async function createCheckoutSession({
  productIds,
  utm = {},
  customerEmail,
  referrerPath,
}: CheckoutParams): Promise<CheckoutSessionResult> {
  try {
    const db = getServerClient();

    if (productIds.length === 0) {
      return {
        url: "",
        orderId: "",
        status: "error",
        error: "No products selected",
      };
    }

    // Fetch product details
    const { data: products, error: productsError } = await db
      .from("products")
      .select("id, price_cents, currency")
      .in("id", productIds);

    if (productsError || !products || products.length === 0) {
      return {
        url: "",
        orderId: "",
        status: "error",
        error: "Products not found",
      };
    }

    // Calculate total
    const amountTotalCents = products.reduce((sum, p) => sum + p.price_cents, 0);
    const currency = products[0]?.currency || "gbp";

    // Create pending order
    const { data: order, error: orderError } = await db
      .from("orders")
      .insert({
        customer_email: customerEmail || "anonymous@dear-frank.co.uk",
        amount_total_cents: amountTotalCents,
        currency,
        status: "pending",
        utm_source: utm.source,
        utm_medium: utm.medium,
        utm_campaign: utm.campaign,
        referrer_path: referrerPath,
      })
      .select("id")
      .single();

    if (orderError || !order) {
      return {
        url: "",
        orderId: "",
        status: "error",
        error: "Failed to create order",
      };
    }

    // Create order items
    for (const product of products) {
      await db.from("order_items").insert({
        order_id: order.id,
        product_id: product.id,
        quantity: 1,
        unit_price_cents: product.price_cents,
        subtotal_cents: product.price_cents,
      });
    }

    // TODO: Replace with real Stripe checkout URL
    // const stripe = getStripeClient();
    // const session = await stripe.checkout.sessions.create({
    //   payment_method_types: ['card'],
    //   line_items: ...
    //   success_url: ...
    //   cancel_url: ...
    //   metadata: { orderId: order.id, utm_source, utm_medium, ... }
    // });
    // return { url: session.url, orderId: order.id, status: 'pending' };

    const placeholderUrl = `/checkout/${order.id}?placeholder=true`;

    return {
      url: placeholderUrl,
      orderId: order.id,
      status: "pending",
    };
  } catch (error) {
    return {
      url: "",
      orderId: "",
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
