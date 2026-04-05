// GET /api/products
// List all products

// POST /api/products
// Create a new product

import { getAllProducts } from "@/lib/sales";
import { getServerClient } from "@/lib/db/client";
import type { Product } from "@/lib/db/types";

export async function GET(req: Request): Promise<Response> {
  try {
    const products = await getAllProducts();
    return Response.json({ products }, { status: 200 });
  } catch (error) {
    console.error("Products error:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();
    const {
      name,
      slug,
      description,
      price_cents,
      product_type,
      is_active = true,
    } = body;

    if (!name || !slug || price_cents === undefined || !product_type) {
      return Response.json(
        { error: "name, slug, price_cents, and product_type are required" },
        { status: 400 }
      );
    }

    const db = getServerClient();

    const { data: product, error } = await db
      .from("products")
      .insert({
        name,
        slug,
        description: description || null,
        price_cents,
        product_type,
        is_active,
        currency: "gbp",
      } as Partial<Product>)
      .select()
      .single();

    if (error || !product) {
      return Response.json(
        { error: error?.message || "Failed to create product" },
        { status: 400 }
      );
    }

    return Response.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Product creation error:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
