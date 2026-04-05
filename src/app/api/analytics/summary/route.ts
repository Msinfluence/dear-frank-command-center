// GET /api/analytics/summary — Return aggregated analytics metrics
import { getAnalyticsSummary, type TimeRange } from "@/lib/analytics";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const range = (searchParams.get("range") as TimeRange) || "30d";

    if (!["7d", "30d", "90d"].includes(range)) {
      return Response.json(
        { error: "range must be 7d, 30d, or 90d" },
        { status: 400 }
      );
    }

    const summary = await getAnalyticsSummary(range);

    return Response.json(summary, { status: 200 });
  } catch (error) {
    console.error("Analytics summary error:", error);
    return Response.json(
      { error: "Failed to fetch analytics summary" },
      { status: 500 }
    );
  }
}
