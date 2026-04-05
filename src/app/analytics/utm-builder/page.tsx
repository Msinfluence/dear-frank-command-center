// UTM builder — create tagged links for Dear Frank campaigns
"use client";
import { useState } from "react";
import Link from "next/link";
import { Copy, Check } from "lucide-react";
import { buildCampaignUrl, DEAR_FRANK_CAMPAIGNS } from "@/lib/analytics/utm";

type CampaignKey = keyof typeof DEAR_FRANK_CAMPAIGNS;

export default function UtmBuilderPage() {
  const [baseUrl, setBaseUrl] = useState("https://www.defrankly.com");
  const [selectedCampaign, setSelectedCampaign] = useState<CampaignKey>("IG_POSTS");
  const [customContent, setCustomContent] = useState("");
  const [copied, setCopied] = useState(false);

  const campaign = DEAR_FRANK_CAMPAIGNS[selectedCampaign];
  const fullUrl = buildCampaignUrl(baseUrl, selectedCampaign, customContent);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const campaignOptions: Array<{ key: CampaignKey; label: string; description: string }> = [
    { key: "IG_BIO", label: "Instagram Bio", description: "Link in profile bio" },
    { key: "IG_STORIES", label: "Instagram Stories", description: "Story sticker or swipe-up" },
    { key: "IG_POSTS", label: "Instagram Posts", description: "Organic feed post" },
    { key: "IG_REELS", label: "Instagram Reels", description: "Reel engagement" },
    { key: "EMAIL_NEWSLETTER", label: "Email Newsletter", description: "Weekly newsletter link" },
    { key: "EMAIL_SEQUENCE", label: "Email Automation", description: "Welcome series or drip" },
    { key: "NEWSLETTER_REFERRAL", label: "Partner Newsletter", description: "Referred from partner" },
  ];

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-baseline justify-between mb-6">
          <div>
            <h2 className="text-2xl font-serif mb-2">UTM Builder</h2>
            <p className="text-muted text-sm">Create tagged links for campaign tracking</p>
          </div>
          <Link
            href="/analytics"
            className="text-sm text-rust hover:underline font-medium"
          >
            ← Back to analytics
          </Link>
        </div>

        {/* Base URL input */}
        <div className="mb-6">
          <label className="text-xs uppercase tracking-wide text-muted block mb-2">Base URL</label>
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://www.defrankly.com"
            className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm font-mono"
          />
          <p className="text-xs text-muted mt-1">Start with the full URL you want to tag</p>
        </div>

        {/* Campaign selection */}
        <div className="mb-6">
          <label className="text-xs uppercase tracking-wide text-muted block mb-3">Campaign source</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {campaignOptions.map(({ key, label, description }) => (
              <button
                key={key}
                onClick={() => setSelectedCampaign(key)}
                className={`p-3 text-left border rounded-lg transition ${
                  selectedCampaign === key
                    ? "border-ink bg-ink bg-opacity-5 ring-1 ring-ink"
                    : "border-[rgba(26,26,26,0.1)] hover:border-[rgba(26,26,26,0.15)]"
                }`}
              >
                <p className={`text-sm font-medium ${selectedCampaign === key ? "text-ink" : ""}`}>
                  {label}
                </p>
                <p className="text-xs text-muted mt-0.5">{description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Custom content tag */}
        <div className="mb-6">
          <label className="text-xs uppercase tracking-wide text-muted block mb-2">Content tag (optional)</label>
          <input
            type="text"
            value={customContent}
            onChange={(e) => setCustomContent(e.target.value.replace(/\s+/g, "_"))}
            placeholder="e.g., memorial_guide, pet_loss_toolkit"
            className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
          />
          <p className="text-xs text-muted mt-1">Identifies the specific content or offer</p>
        </div>

        {/* Campaign details */}
        <div className="mb-8 p-4 bg-[rgba(26,26,26,0.02)] rounded-lg border border-[rgba(26,26,26,0.08)]">
          <p className="text-xs uppercase tracking-wide text-muted mb-3">UTM Parameters</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted">Source: </span>
              <span className="font-mono font-medium">{campaign.source}</span>
            </div>
            <div>
              <span className="text-muted">Medium: </span>
              <span className="font-mono font-medium">{campaign.medium}</span>
            </div>
            <div>
              <span className="text-muted">Campaign: </span>
              <span className="font-mono font-medium">{campaign.campaign}</span>
            </div>
            {customContent && (
              <div>
                <span className="text-muted">Content: </span>
                <span className="font-mono font-medium">{customContent}</span>
              </div>
            )}
          </div>
        </div>

        {/* Generated URL with copy button */}
        <div className="mb-8">
          <label className="text-xs uppercase tracking-wide text-muted block mb-2">Generated URL</label>
          <div className="flex gap-2">
            <div className="flex-1 px-3 py-3 bg-white border border-[rgba(26,26,26,0.1)] rounded font-mono text-sm break-all overflow-x-auto">
              {fullUrl}
            </div>
            <button
              onClick={copyToClipboard}
              className={`px-4 py-3 rounded-md transition flex-shrink-0 ${
                copied
                  ? "bg-sage text-paper"
                  : "bg-ink text-paper hover:bg-opacity-80"
              }`}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
          <p className="text-xs text-muted mt-2">
            {copied ? "Copied to clipboard!" : "Click to copy the complete URL"}
          </p>
        </div>

        {/* Quick reference */}
        <div className="border border-dashed border-[rgba(26,26,26,0.15)] rounded-lg p-4">
          <p className="text-xs uppercase tracking-wide text-muted mb-2">Quick reference</p>
          <ul className="text-xs text-muted space-y-1">
            <li>• Share the generated URL in Instagram stories, posts, or bio</li>
            <li>• Use different content tags to track specific offers or resources</li>
            <li>• View all campaign performance in Analytics dashboard</li>
            <li>• UTM parameters are preserved across redirects and URL shorteners</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
