// Overview page — the "how's this week looking" home.
import { getServerClient } from "@/lib/db/client";
import { formatRelative } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function getOverviewData() {
  const db = getServerClient();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000).toISOString();

  const [scheduled, posted, recent] = await Promise.all([
    db.from("posts").select("id, scheduled_for, content_type, caption", { count: "exact" })
      .eq("status", "scheduled").gte("scheduled_for", now.toISOString()).order("scheduled_for").limit(10),
    db.from("posts").select("id, performance_score", { count: "exact" })
      .eq("status", "posted").gte("posted_at", sevenDaysAgo),
    db.from("posts").select("id, caption, performance_score, posted_at, content_type")
      .eq("status", "posted").not("performance_score", "is", null)
      .order("performance_score", { ascending: false }).limit(3),
  ]);

  const avgScore = posted.data?.length
    ? posted.data.reduce((s, p) => s + (p.performance_score ?? 0), 0) / posted.data.length
    : 0;

  return {
    queueDepth: scheduled.count ?? 0,
    postedThisWeek: posted.count ?? 0,
    avgScore,
    nextPosts: scheduled.data ?? [],
    topPerformers: recent.data ?? [],
  };
}

export default async function OverviewPage() {
  const data = await getOverviewData().catch(() => null);

  if (!data) {
    return (
      <div>
        <h2 className="text-2xl font-serif mb-2">Overview</h2>
        <p className="text-muted">Database not connected yet. Set NEXT_PUBLIC_SUPABASE_URL and run migrations.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-serif mb-8">This week</h2>

      <div className="grid grid-cols-3 gap-4 mb-10">
        <Stat label="Scheduled" value={data.queueDepth} suffix="posts in queue" />
        <Stat label="Posted · 7d" value={data.postedThisWeek} suffix="posts" />
        <Stat label="Avg score" value={(data.avgScore * 100).toFixed(0)} suffix="/ 100" />
      </div>

      <section className="mb-10">
        <h3 className="text-lg font-serif mb-3">Next up</h3>
        {data.nextPosts.length === 0 ? (
          <p className="text-sm text-muted">Queue is empty. The daily cron will top it up at 06:00.</p>
        ) : (
          <ul className="space-y-2">
            {data.nextPosts.map((p) => (
              <li key={p.id} className="flex items-baseline gap-4 text-sm border-b border-[rgba(26,26,26,0.06)] pb-2">
                <span className="text-xs text-muted w-20">{formatRelative(p.scheduled_for)}</span>
                <span className="text-xs text-sage uppercase tracking-wide w-24">{p.content_type}</span>
                <span className="flex-1 truncate">{p.caption}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="text-lg font-serif mb-3">Top performers</h3>
        {data.topPerformers.length === 0 ? (
          <p className="text-sm text-muted">No scored posts yet — takes 48h after first post.</p>
        ) : (
          <ul className="space-y-2">
            {data.topPerformers.map((p) => (
              <li key={p.id} className="flex items-baseline gap-4 text-sm border-b border-[rgba(26,26,26,0.06)] pb-2">
                <span className="font-medium w-12 tabular-nums">
                  {((p.performance_score ?? 0) * 100).toFixed(0)}
                </span>
                <span className="text-xs text-sage uppercase tracking-wide w-24">{p.content_type}</span>
                <span className="flex-1 truncate">{p.caption}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number | string; suffix: string }) {
  return (
    <div className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
      <p className="text-xs text-muted uppercase tracking-wide">{label}</p>
      <p className="text-3xl font-serif mt-2">{value}</p>
      <p className="text-xs text-muted mt-1">{suffix}</p>
    </div>
  );
}
