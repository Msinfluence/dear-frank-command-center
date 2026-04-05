// POST /api/sales/checkout
// Create a Stripe checkout session

import { createCheckoutSession } from "@/lib/sales";
import type { CheckoutSessionResult } from "@/lib/sales";

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();
    const { productIds, utm, customerEmail, referrerPath } = body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return Response.json(
        { error: "productIds is required and must be a non-empty array" },
        { status: 400 }
      );
    }

    const result = await createCheckoutSession({
      productIds,
      utm,
      customerEmail,
      referrerPath,
    });

    if (result.status === "error") {
      return Response.json(result, { status: 400 });
    }

    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error("Checkout error:", error);
    return Response.json(
      {
        status: "error",
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
