// Sales queries
import { getServerClient } from "@/lib/db/client";
import type {
  SalesSummary,
  RevenueByChannel,
  TopProduct,
} from "./types";
import type { Order, OrderItem, Product } from "@/lib/db/types";

interface DateRange {
  from: string;
  to: string;
}

/**
 * Get sales summary for a date range.
 * @param range - Date range with from/to ISO strings
 * @returns Summary with revenue, order count, AOV, conversion rate
 */
export async function getSalesSummary(range: DateRange): Promise<SalesSummary> {
  const db = getServerClient();

  const { data: orders, error } = await db
    .from("orders")
    .select("amount_total_cents, status")
    .eq("status", "paid")
    .gte("created_at", range.from)
    .lte("created_at", range.to);

  if (error) {
    console.error("Error fetching orders:", error);
    return {
      totalRevenueCents: 0,
      orderCount: 0,
      averageOrderValueCents: 0,
      conversionRate: null,
      dateRange: range,
    };
  }

  const totalRevenueCents = orders?.reduce((sum, o) => sum + o.amount_total_cents, 0) || 0;
  const orderCount = orders?.length || 0;
  const averageOrderValueCents = orderCount > 0 ? Math.round(totalRevenueCents / orderCount) : 0;

  return {
    totalRevenueCents,
    orderCount,
    averageOrderValueCents,
    conversionRate: null, // Would need analytics data
    dateRange: range,
  };
}

/**
 * Get recent paid orders.
 * @param limit - Maximum number of orders to return
 * @returns Array of recent orders with order items and product names
 */
export async function getRecentOrders(limit: number = 10): Promise<
  (Order & { items: (OrderItem & { product: Product })[] })[]
> {
  const db = getServerClient();

  const { data: orders, error } = await db
    .from("orders")
    .select(
      `
      id, stripe_session_id, stripe_payment_intent_id, customer_email, customer_name,
      amount_total_cents, currency, status, utm_source, utm_medium, utm_campaign,
      referrer_path, created_at, paid_at,
      order_items (
        id, quantity, unit_price_cents, subtotal_cents, created_at,
        products (id, name, slug, description, price_cents, currency, product_type, is_active, created_at, updated_at)
      )
      `
    )
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error fetching recent orders:", error);
    return [];
  }

  return (orders || []).map((o: any) => ({
    ...o,
    items: (o.order_items || []).map((item: any) => ({
      ...item,
      product: item.products,
    })),
  }));
}

/**
 * Get revenue breakdown by UTM source and campaign.
 * @param range - Date range with from/to ISO strings
 * @returns Array of revenue by channel
 */
export async function getRevenueByChannel(range: DateRange): Promise<RevenueByChannel[]> {
  const db = getServerClient();

  const { data: orders, error } = await db
    .from("orders")
    .select("utm_source, utm_campaign, amount_total_cents")
    .eq("status", "paid")
    .gte("created_at", range.from)
    .lte("created_at", range.to);

  if (error) {
    console.error("Error fetching orders by channel:", error);
    return [];
  }

  // Group by utm_source + utm_campaign
  const byChannel = new Map<string, { count: number; revenue: number }>();

  (orders || []).forEach((o) => {
    const key = `${o.utm_source || "direct"}|${o.utm_campaign || "organic"}`;
    const existing = byChannel.get(key) || { count: 0, revenue: 0 };
    byChannel.set(key, {
      count: existing.count + 1,
      revenue: existing.revenue + o.amount_total_cents,
    });
  });

  return Array.from(byChannel.entries()).map(([key, data]) => {
    const [source, campaign] = key.split("|");
    return {
      source: source === "direct" ? null : source,
      campaign: campaign === "organic" ? null : campaign,
      orderCount: data.count,
      revenueCents: data.revenue,
    };
  });
}

/**
 * Get top selling products by revenue.
 * @param range - Date range with from/to ISO strings
 * @param limit - Maximum number of products to return
 * @returns Array of top products with sales metrics
 */
export async function getTopProducts(
  range: DateRange,
  limit: number = 5
): Promise<TopProduct[]> {
  const db = getServerClient();

  const { data: items, error } = await db
    .from("order_items")
    .select(
      `
      quantity, subtotal_cents,
      products (id, stripe_product_id, name, slug, description, price_cents, currency, product_type, is_active, created_at, updated_at),
      orders (created_at)
      `
    )
    .gte("orders.created_at", range.from)
    .lte("orders.created_at", range.to);

  if (error) {
    console.error("Error fetching top products:", error);
    return [];
  }

  // Group by product
  const byProduct = new Map<
    string,
    {
      product: Product;
      quantity: number;
      revenue: number;
      orderCount: number;
    }
  >();

  (items || []).forEach((item: any) => {
    const productId = item.products.id;
    const existing = byProduct.get(productId) || {
      product: item.products,
      quantity: 0,
      revenue: 0,
      orderCount: 0,
    };

    byProduct.set(productId, {
      ...existing,
      quantity: existing.quantity + item.quantity,
      revenue: existing.revenue + item.subtotal_cents,
      orderCount: existing.orderCount + 1,
    });
  });

  return Array.from(byProduct.values())
    .map((data) => ({
      product: data.product,
      orderCount: data.orderCount,
      revenueCents: data.revenue,
      quantitySold: data.quantity,
    }))
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, limit);
}

/**
 * Get all products (for product management page).
 * @returns Array of all products
 */
export async function getAllProducts(): Promise<Product[]> {
  const db = getServerClient();

  const { data: products, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching products:", error);
    return [];
  }

  return products || [];
}

/**
 * Get a single product by ID.
 * @param id - Product ID
 * @returns Product or null
 */
export async function getProductById(id: string): Promise<Product | null> {
  const db = getServerClient();

  const { data: product, error } = await db
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !product) {
    console.error("Error fetching product:", error);
    return null;
  }

  return product;
}
