// Stripe webhook handler
// TODO: Implement real Stripe webhook verification once Stripe is configured

import { getServerClient } from "@/lib/db/client";

interface WebhookPayload {
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

/**
 * Handle Stripe webhook events.
 *
 * TODO: Once Stripe is set up:
 * 1. Verify signature using stripe.webhooks.constructEvent()
 * 2. Handle more event types (charge.refunded, invoice.payment_failed, etc.)
 * 3. Implement idempotency keys to prevent duplicate processing
 *
 * Supported events:
 * - checkout.session.completed: Mark order as paid
 * - payment_intent.payment_failed: Mark order as failed
 *
 * @param signature - Stripe signature from webhook header
 * @param rawBody - Raw request body as string
 * @returns Result object with status and message
 */
export async function handleStripeWebhook(
  signature: string,
  rawBody: string
): Promise<{ status: "success" | "error"; message: string }> {
  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return {
        status: "error",
        message: "STRIPE_WEBHOOK_SECRET not configured",
      };
    }

    // TODO: Replace with real Stripe webhook verification
    // const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

    // For now, parse manually (NOT SECURE - for scaffolding only)
    let event: WebhookPayload;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return {
        status: "error",
        message: "Invalid JSON payload",
      };
    }

    const db = getServerClient();

    // Handle checkout.session.completed
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Record<string, unknown>;
      const sessionId = session.id as string;
      const paymentIntentId = session.payment_intent as string | null;

      // Update order to paid
      const { error } = await db
        .from("orders")
        .update({
          status: "paid",
          stripe_session_id: sessionId,
          stripe_payment_intent_id: paymentIntentId,
          paid_at: new Date().toISOString(),
        })
        .eq("stripe_session_id", sessionId);

      if (error) {
        return {
          status: "error",
          message: `Failed to update order: ${error.message}`,
        };
      }

      return {
        status: "success",
        message: "Order marked as paid",
      };
    }

    // Handle payment_intent.payment_failed
    if (event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Record<string, unknown>;
      const paymentIntentId = intent.id as string;

      // Update order to failed
      const { error } = await db
        .from("orders")
        .update({
          status: "failed",
          stripe_payment_intent_id: paymentIntentId,
        })
        .eq("stripe_payment_intent_id", paymentIntentId);

      if (error) {
        return {
          status: "error",
          message: `Failed to update order: ${error.message}`,
        };
      }

      return {
        status: "success",
        message: "Order marked as failed",
      };
    }

    // Unhandled event type
    return {
      status: "success",
      message: `Event type ${event.type} received but not handled`,
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
