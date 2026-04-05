// Sales dashboard — revenue, orders, products, attribution
// Server-rendered (force-dynamic) to show real-time data

import { formatDateTime, formatCurrency } from "@/lib/utils";
import { getSalesSummary, getRecentOrders, getRevenueByChannel, getTopProducts } from "@/lib/sales";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function SalesPage() {
  // Get date range (this month)
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const range = {
    from: startOfMonth.toISOString(),
    to: endOfMonth.toISOString(),
  };

  // Fetch all data in parallel
  const [summary, recentOrders, revenueByChannel, topProducts] = await Promise.all([
    getSalesSummary(range),
    getRecentOrders(10),
    getRevenueByChannel(range),
    getTopProducts(range, 5),
  ]);

  return (
    <div>
      {/* Header */}
      <div className="flex items-baseline justify-between mb-8">
        <h2 className="text-2xl font-serif">Sales</h2>
        <Link
          href="/sales/products"
          className="text-sm px-4 py-2 border border-[rgba(26,26,26,0.15)] rounded-md text-muted hover:bg-[rgba(26,26,26,0.04)]"
        >
          Manage products →
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total revenue */}
        <div className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-muted mb-1">Total revenue</p>
          <p className="text-2xl font-serif text-ink">
            {formatCurrency(summary.totalRevenueCents, summary.dateRange.from ? "gbp" : "gbp")}
          </p>
          <p className="text-xs text-muted mt-2">
            {new Date(range.from).toLocaleDateString("en-GB", { month: "long" })} 2026
          </p>
        </div>

        {/* Orders count */}
        <div className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-muted mb-1">Orders</p>
          <p className="text-2xl font-serif text-ink">{summary.orderCount}</p>
          <p className="text-xs text-muted mt-2">paid orders</p>
        </div>

        {/* Average order value */}
        <div className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-muted mb-1">AOV</p>
          <p className="text-2xl font-serif text-ink">
            {formatCurrency(summary.averageOrderValueCents, "gbp")}
          </p>
          <p className="text-xs text-muted mt-2">per order</p>
        </div>

        {/* Conversion rate */}
        <div className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
          <p className="text-xs uppercase tracking-wide text-muted mb-1">Conversion</p>
          <p className="text-2xl font-serif text-ink">
            {summary.conversionRate !== null ? `${(summary.conversionRate * 100).toFixed(1)}%` : "—"}
          </p>
          <p className="text-xs text-muted mt-2">
            {summary.conversionRate === null ? "needs analytics" : "visitors to customer"}
          </p>
        </div>
      </div>

      {/* Recent orders table */}
      <div className="mb-8">
        <h3 className="text-lg font-serif mb-4">Recent orders</h3>
        {recentOrders.length === 0 ? (
          <div className="border border-dashed border-[rgba(26,26,26,0.15)] rounded-lg p-8 text-center">
            <p className="text-sm text-muted">No orders yet.</p>
          </div>
        ) : (
          <div className="border border-[rgba(26,26,26,0.08)] rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(26,26,26,0.08)] bg-[rgba(26,26,26,0.02)]">
                  <th className="px-4 py-3 text-left font-medium text-muted">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-muted">Customer</th>
                  <th className="px-4 py-3 text-left font-medium text-muted">Products</th>
                  <th className="px-4 py-3 text-left font-medium text-muted">Amount</th>
                  <th className="px-4 py-3 text-left font-medium text-muted">Attribution</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-[rgba(26,26,26,0.08)] hover:bg-[rgba(26,26,26,0.02)]">
                    <td className="px-4 py-3 text-muted tabular-nums">
                      {formatDateTime(order.paid_at || order.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-ink">{order.customer_name || "Anonymous"}</p>
                        <p className="text-xs text-muted">{order.customer_email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {order.items.map((item, idx) => (
                        <div key={item.id}>
                          {item.product.name} <span className="text-muted">×{item.quantity}</span>
                          {idx < order.items.length - 1 && ","}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 font-medium">{formatCurrency(order.amount_total_cents, "gbp")}</td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {order.utm_source ? `${order.utm_source} / ${order.utm_campaign || "organic"}` : "direct"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Two-column layout for channels and products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue by channel */}
        <div>
          <h3 className="text-lg font-serif mb-4">Revenue by channel</h3>
          {revenueByChannel.length === 0 ? (
            <div className="border border-dashed border-[rgba(26,26,26,0.15)] rounded-lg p-6 text-center">
              <p className="text-sm text-muted">No orders with attribution yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {revenueByChannel
                .sort((a, b) => b.revenueCents - a.revenueCents)
                .map((channel) => (
                  <div key={`${channel.source}|${channel.campaign}`} className="border border-[rgba(26,26,26,0.08)] rounded p-3">
                    <div className="flex items-baseline justify-between mb-1">
                      <span className="text-sm font-medium text-ink">
                        {channel.source || "Direct"} / {channel.campaign || "Organic"}
                      </span>
                      <span className="text-sm font-medium">
                        {formatCurrency(channel.revenueCents, "gbp")}
                      </span>
                    </div>
                    <p className="text-xs text-muted">{channel.orderCount} orders</p>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Top products */}
        <div>
          <h3 className="text-lg font-serif mb-4">Top products</h3>
          {topProducts.length === 0 ? (
            <div className="border border-dashed border-[rgba(26,26,26,0.15)] rounded-lg p-6 text-center">
              <p className="text-sm text-muted">No sales yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {topProducts.map((item) => (
                <div key={item.product.id} className="border border-[rgba(26,26,26,0.08)] rounded p-3">
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-sm font-medium text-ink">{item.product.name}</span>
                    <span className="text-sm font-medium">
                      {formatCurrency(item.revenueCents, "gbp")}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    {item.quantitySold} sold • {item.orderCount} orders
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SalesPage;
