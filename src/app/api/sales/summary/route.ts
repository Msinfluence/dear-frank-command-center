// GET /api/sales/summary
// Get sales dashboard data for a date range

import {
  getSalesSummary,
  getRecentOrders,
  getRevenueByChannel,
  getTopProducts,
} from "@/lib/sales";

export async function GET(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const fromParam = url.searchParams.get("from");
    const toParam = url.searchParams.get("to");

    // Default to current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const from = fromParam || startOfMonth.toISOString();
    const to = toParam || endOfMonth.toISOString();

    const range = { from, to };

    // Fetch all data in parallel
    const [summary, recentOrders, revenueByChannel, topProducts] = await Promise.all([
      getSalesSummary(range),
      getRecentOrders(10),
      getRevenueByChannel(range),
      getTopProducts(range, 5),
    ]);

    return Response.json(
      {
        summary,
        recentOrders,
        revenueByChannel,
        topProducts,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Summary error:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
