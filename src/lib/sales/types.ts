// Sales module types
import type { Product, Order, OrderItem } from "@/lib/db/types";

export interface SalesSummary {
  totalRevenueCents: number;
  orderCount: number;
  averageOrderValueCents: number;
  conversionRate: number | null;
  dateRange: { from: string; to: string };
}

export interface RevenueByChannel {
  source: string | null;
  campaign: string | null;
  orderCount: number;
  revenueCents: number;
}

export interface ConversionMetrics {
  totalVisitors: number;
  totalOrders: number;
  conversionRate: number;
  averageOrderValueCents: number;
}

export interface TopProduct {
  product: Product;
  orderCount: number;
  revenueCents: number;
  quantitySold: number;
}

export interface CheckoutSessionResult {
  url: string;
  orderId: string;
  status: "pending" | "error";
  error?: string;
}

export interface WebhookEvent {
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}
