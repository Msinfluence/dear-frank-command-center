// Experiments page — shows what the Learn/Adapt engine is learning.
"use client";
import { getServerClient } from "@/lib/db/client";
import type { BanditArm, Experiment, Pillar } from "@/lib/db/types";
import { useState, useEffect } from "react";
import { X } from "lucide-react";

interface ClientExperimentsPageProps {
  arms: BanditArm[];
  experiments: Experiment[];
  pillars: Pillar[];
}

function ClientExperimentsPage({
  arms: initialArms,
  experiments: initialExperiments,
  pillars,
}: ClientExperimentsPageProps) {
  const [arms, setArms] = useState(initialArms);
  const [experiments, setExperiments] = useState(initialExperiments);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    hypothesis: "",
    feature_under_test: "hook_pattern" as const,
    variants: ["", ""],
    posts_per_variant: 3,
    pillar_id: "",
  });
  const [creating, setCreating] = useState(false);

  const byFeature = arms.reduce<Record<string, BanditArm[]>>((acc, arm) => {
    (acc[arm.feature_name] ??= []).push(arm);
    return acc;
  }, {});

  const addVariant = () => {
    if (formData.variants.length < 4) {
      setFormData({
        ...formData,
        variants: [...formData.variants, ""],
      });
    }
  };

  const removeVariant = (idx: number) => {
    if (formData.variants.length > 2) {
      setFormData({
        ...formData,
        variants: formData.variants.filter((_, i) => i !== idx),
      });
    }
  };

  const updateVariant = (idx: number, value: string) => {
    const updated = [...formData.variants];
    updated[idx] = value;
    setFormData({ ...formData, variants: updated });
  };

  const createExperiment = async () => {
    if (!formData.name.trim() || !formData.hypothesis.trim()) {
      alert("Name and hypothesis are required");
      return;
    }
    if (formData.variants.some((v) => !v.trim())) {
      alert("All variants must be filled");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          hypothesis: formData.hypothesis,
          feature_under_test: formData.feature_under_test,
          variants: formData.variants,
          posts_per_variant: formData.posts_per_variant,
          pillar_id: formData.pillar_id || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(`Failed: ${err.error}`);
        return;
      }

      const newExp = await res.json();
      setExperiments([newExp, ...experiments]);
      setShowModal(false);
      setFormData({
        name: "",
        hypothesis: "",
        feature_under_test: "hook_pattern",
        variants: ["", ""],
        posts_per_variant: 3,
        pillar_id: "",
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="flex items-baseline justify-between mb-8">
        <div>
          <h2 className="text-2xl font-serif mb-2">Learn / Adapt</h2>
          <p className="text-muted text-sm">
            Thompson sampling across content features. Arms with more pulls + higher rewards win more often.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-ink text-paper text-sm px-4 py-2 rounded-md hover:bg-opacity-80"
        >
          New experiment
        </button>
      </div>

      <section className="mb-10">
        <h3 className="text-lg font-serif mb-4">Bandit state</h3>
        {Object.entries(byFeature).length === 0 ? (
          <p className="text-sm text-muted">No bandit arms yet.</p>
        ) : (
          Object.entries(byFeature).map(([feature, featureArms]) => (
            <div key={feature} className="mb-6">
              <p className="text-xs uppercase tracking-wide text-sage mb-2">{feature}</p>
              <div className="space-y-1">
                {featureArms.map((arm) => {
                  const mean = arm.alpha / (arm.alpha + arm.beta);
                  return (
                    <div key={arm.id} className="flex items-center gap-3 text-sm">
                      <span className="w-32 font-mono text-xs">{arm.feature_value}</span>
                      <div className="flex-1 h-2 bg-[rgba(26,26,26,0.06)] rounded-full overflow-hidden">
                        <div className="h-full bg-sage" style={{ width: `${mean * 100}%` }} />
                      </div>
                      <span className="w-12 text-right tabular-nums text-xs text-muted">{(mean * 100).toFixed(0)}%</span>
                      <span className="w-16 text-right tabular-nums text-xs text-muted">{arm.pulls} pulls</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>

      <section>
        <h3 className="text-lg font-serif mb-4">Experiments</h3>
        {experiments.length === 0 ? (
          <p className="text-sm text-muted">No experiments yet.</p>
        ) : (
          <ul className="space-y-3">
            {experiments.map((e) => (
              <li key={e.id} className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-medium">{e.name}</span>
                  <span className={`text-xs uppercase tracking-wide px-2 py-0.5 rounded ${
                    e.status === "running" ? "bg-warmth text-ink"
                    : e.status === "concluded" ? "bg-sage text-paper"
                    : "bg-rust text-paper"
                  }`}>{e.status}</span>
                </div>
                <p className="text-xs text-muted mb-2">{e.hypothesis}</p>
                <p className="text-xs text-muted">
                  Testing: <span className="font-mono">{e.feature_under_test}</span> · Variants: {e.variants.join(", ")}
                </p>
                {e.result && (
                  <p className="text-xs mt-2 text-ink">
                    Winner: <span className="font-medium">{e.result.winner}</span> · confidence {(e.result.confidence * 100).toFixed(0)}%
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-lg font-serif">New experiment</h3>
              <button onClick={() => setShowModal(false)} className="text-muted">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Question hooks vs statements"
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                />
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">Hypothesis</label>
                <textarea
                  value={formData.hypothesis}
                  onChange={(e) => setFormData({ ...formData, hypothesis: e.target.value })}
                  placeholder="Why do you think this will improve engagement?"
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm h-20"
                />
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">Feature under test</label>
                <select
                  value={formData.feature_under_test}
                  onChange={(e) => setFormData({ ...formData, feature_under_test: e.target.value as any })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                >
                  <option value="hook_pattern">Hook pattern</option>
                  <option value="caption_length_bucket">Caption length</option>
                  <option value="posting_hour">Posting hour</option>
                  <option value="day_of_week">Day of week</option>
                </select>
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">Pillar (optional)</label>
                <select
                  value={formData.pillar_id}
                  onChange={(e) => setFormData({ ...formData, pillar_id: e.target.value })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                >
                  <option value="">All pillars</option>
                  {pillars.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-2">Variants</label>
                <div className="space-y-2 mb-2">
                  {formData.variants.map((variant, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={variant}
                        onChange={(e) => updateVariant(idx, e.target.value)}
                        placeholder={`Variant ${idx + 1}`}
                        className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                      />
                      {formData.variants.length > 2 && (
                        <button
                          onClick={() => removeVariant(idx)}
                          className="px-2 py-2 text-rust border border-[rgba(26,26,26,0.15)] rounded hover:bg-rust hover:bg-opacity-10"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {formData.variants.length < 4 && (
                  <button
                    onClick={addVariant}
                    className="text-xs text-rust hover:underline font-medium"
                  >
                    + Add variant
                  </button>
                )}
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">Posts per variant</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.posts_per_variant}
                  onChange={(e) => setFormData({ ...formData, posts_per_variant: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.15)] rounded text-sm hover:bg-[rgba(26,26,26,0.04)]"
              >
                Cancel
              </button>
              <button
                onClick={createExperiment}
                disabled={creating}
                className="flex-1 px-3 py-2 bg-ink text-paper rounded text-sm hover:bg-opacity-80 disabled:opacity-40"
              >
                {creating ? "Creating…" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const dynamic = "force-dynamic";

async function getLearnData() {
  const db = getServerClient();
  const [arms, experiments, pillars] = await Promise.all([
    db.from("bandit_arms").select("*").order("feature_name").order("alpha", { ascending: false }),
    db.from("experiments").select("*").order("started_at", { ascending: false }).limit(20),
    db.from("pillars").select("*").eq("is_active", true),
  ]);
  return {
    arms: (arms.data ?? []) as BanditArm[],
    experiments: (experiments.data ?? []) as Experiment[],
    pillars: (pillars.data ?? []) as Pillar[],
  };
}

export default async function ExperimentsPage() {
  const { arms, experiments, pillars } = await getLearnData().catch(() => ({
    arms: [],
    experiments: [],
    pillars: [],
  }));

  return <ClientExperimentsPage arms={arms} experiments={experiments} pillars={pillars} />;
}
