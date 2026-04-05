// Analytics dashboard page — traffic insights, UTM attribution, and referrer tracking
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { AnalyticsSummary, TimeRange } from "@/lib/analytics";

export default function AnalyticsPage() {
  const [range, setRange] = useState<TimeRange>("30d");
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/analytics/summary?range=${range}`);
        if (!res.ok) throw new Error("Failed to fetch summary");
        const data = await res.json();
        setSummary(data);
      } catch (error) {
        console.error("Error fetching analytics:", error);
        setSummary(null);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [range]);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-8">
        <div>
          <h2 className="text-2xl font-serif mb-2">Analytics</h2>
          <p className="text-muted text-sm">Traffic sources, UTM attribution, referrers</p>
        </div>
        <div className="flex gap-2 text-xs">
          {(["7d", "30d", "90d"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-full border ${
                range === r
                  ? "bg-ink text-paper border-ink"
                  : "border-[rgba(26,26,26,0.15)] text-muted hover:bg-[rgba(26,26,26,0.04)]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : !summary || summary.total_views === 0 ? (
        <div className="border border-dashed border-[rgba(26,26,26,0.15)] rounded-lg p-8 text-center">
          <p className="text-sm text-muted mb-4">No analytics data yet.</p>
          <p className="text-xs text-muted mb-6">
            Events will appear here once you start tracking page views and link clicks.
          </p>
          <Link
            href="/analytics/utm-builder"
            className="inline-block text-sm text-rust hover:underline font-medium"
          >
            Build UTM links →
          </Link>
        </div>
      ) : (
        <>
          {/* Top-level metrics */}
          <section className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            <MetricCard
              label="Page views"
              value={summary.total_views.toLocaleString()}
            />
            <MetricCard
              label="Unique sessions"
              value={summary.unique_sessions.toLocaleString()}
            />
            <MetricCard
              label="Avg. session depth"
              value={summary.avg_session_depth.toFixed(1)}
            />
            <MetricCard
              label="Bounce rate"
              value={`${Math.min(100, summary.bounce_rate).toFixed(0)}%`}
            />
          </section>

          {/* Traffic sources */}
          {summary.traffic_sources.length > 0 && (
            <section className="mb-10">
              <h3 className="text-lg font-serif mb-4">Traffic sources</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(26,26,26,0.1)]">
                      <th className="text-left px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Source</th>
                      <th className="text-left px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Medium</th>
                      <th className="text-right px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Views</th>
                      <th className="text-right px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Sessions</th>
                      <th className="text-right px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Conv. rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.traffic_sources.slice(0, 8).map((source, idx) => (
                      <tr key={idx} className="border-b border-[rgba(26,26,26,0.05)]">
                        <td className="px-3 py-3">{source.source}</td>
                        <td className="px-3 py-3 text-muted">{source.medium}</td>
                        <td className="text-right px-3 py-3 tabular-nums">{source.views.toLocaleString()}</td>
                        <td className="text-right px-3 py-3 tabular-nums">{source.sessions.toLocaleString()}</td>
                        <td className="text-right px-3 py-3 tabular-nums text-rust font-medium">
                          {source.conversion_rate.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Top pages */}
          {summary.top_pages.length > 0 && (
            <section className="mb-10">
              <h3 className="text-lg font-serif mb-4">Top pages</h3>
              <ul className="space-y-2">
                {summary.top_pages.map((page, idx) => (
                  <li
                    key={idx}
                    className="flex items-baseline justify-between px-3 py-2 border border-[rgba(26,26,26,0.08)] rounded-lg bg-white hover:bg-[rgba(26,26,26,0.02)]"
                  >
                    <code className="text-sm font-mono text-muted flex-1">{page.path}</code>
                    <div className="flex gap-6 text-xs">
                      <span className="tabular-nums text-right">
                        <span className="text-muted">Views: </span>
                        <span className="font-medium">{page.views.toLocaleString()}</span>
                      </span>
                      <span className="tabular-nums text-right">
                        <span className="text-muted">Sessions: </span>
                        <span className="font-medium">{page.sessions.toLocaleString()}</span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Top referrers */}
          {summary.top_referrers.length > 0 && (
            <section className="mb-10">
              <h3 className="text-lg font-serif mb-4">Top referrers</h3>
              <ul className="space-y-2">
                {summary.top_referrers.map((ref, idx) => (
                  <li
                    key={idx}
                    className="flex items-baseline justify-between px-3 py-2 border border-[rgba(26,26,26,0.08)] rounded-lg bg-white hover:bg-[rgba(26,26,26,0.02)]"
                  >
                    <code className="text-sm font-mono text-muted flex-1 truncate">
                      {ref.referrer}
                    </code>
                    <div className="flex gap-6 text-xs flex-shrink-0 ml-4">
                      <span className="tabular-nums text-right">
                        <span className="text-muted">Views: </span>
                        <span className="font-medium">{ref.views.toLocaleString()}</span>
                      </span>
                      <span className="tabular-nums text-right">
                        <span className="text-muted">Sessions: </span>
                        <span className="font-medium">{ref.sessions.toLocaleString()}</span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* UTM campaign performance */}
          {summary.utm_campaigns.length > 0 && (
            <section className="mb-10">
              <h3 className="text-lg font-serif mb-4">UTM campaigns</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(26,26,26,0.1)]">
                      <th className="text-left px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Source</th>
                      <th className="text-left px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Medium</th>
                      <th className="text-left px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Campaign</th>
                      <th className="text-right px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Views</th>
                      <th className="text-right px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Sessions</th>
                      <th className="text-right px-3 py-2 text-xs uppercase tracking-wide text-muted font-medium">Depth</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.utm_campaigns.slice(0, 10).map((campaign, idx) => (
                      <tr key={idx} className="border-b border-[rgba(26,26,26,0.05)]">
                        <td className="px-3 py-3 font-mono text-xs">{campaign.source}</td>
                        <td className="px-3 py-3 font-mono text-xs text-muted">{campaign.medium}</td>
                        <td className="px-3 py-3 font-mono text-xs text-sage">{campaign.campaign}</td>
                        <td className="text-right px-3 py-3 tabular-nums">{campaign.views.toLocaleString()}</td>
                        <td className="text-right px-3 py-3 tabular-nums">{campaign.sessions.toLocaleString()}</td>
                        <td className="text-right px-3 py-3 tabular-nums text-rust font-medium">
                          {campaign.avg_session_depth.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
      <p className="text-xs uppercase tracking-wide text-muted mb-1">{label}</p>
      <p className="text-2xl font-serif text-ink">{value}</p>
    </div>
  );
}
