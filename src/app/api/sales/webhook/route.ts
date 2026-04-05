// POST /api/sales/webhook
// Stripe webhook handler

import { handleStripeWebhook } from "@/lib/sales";

export async function POST(req: Request): Promise<Response> {
  try {
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      return Response.json(
        { error: "Missing stripe-signature header" },
        { status: 400 }
      );
    }

    // Get raw body as string (needed for signature verification)
    const body = await req.text();

    const result = await handleStripeWebhook(signature, body);

    if (result.status === "error") {
      return Response.json(result, { status: 400 });
    }

    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error("Webhook error:", error);
    return Response.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
