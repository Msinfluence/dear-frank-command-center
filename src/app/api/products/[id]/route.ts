// PATCH/DELETE /api/products/[id]
// Update or delete a product

import { getServerClient } from "@/lib/db/client";
import type { Product } from "@/lib/db/types";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await params;
    const db = getServerClient();
    const body = await req.json();

    // Validate
    if (!body.name && !body.slug && body.price_cents === undefined && body.is_active === undefined && !body.description) {
      return Response.json(
        { error: "No fields to update" },
        { status: 400 }
      );
    }

    const updateData: Partial<Product> = {};

    if (body.name) updateData.name = body.name;
    if (body.slug) updateData.slug = body.slug;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.price_cents !== undefined) updateData.price_cents = body.price_cents;
    if (body.product_type) updateData.product_type = body.product_type;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;
    if (body.stripe_product_id !== undefined) updateData.stripe_product_id = body.stripe_product_id;

    updateData.updated_at = new Date().toISOString();

    const { data: product, error } = await db
      .from("products")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error || !product) {
      return Response.json(
        { error: error?.message || "Product not found" },
        { status: 404 }
      );
    }

    return Response.json({ product }, { status: 200 });
  } catch (error) {
    console.error("Product update error:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await params;
    const db = getServerClient();

    const { error } = await db
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      return Response.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return Response.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Product delete error:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
