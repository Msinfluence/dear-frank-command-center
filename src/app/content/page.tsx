// Content page — queue view + manual generate trigger
"use client";
import { useEffect, useState } from "react";
import { formatDateTime } from "@/lib/utils";
import { Trash2, X } from "lucide-react";

type Post = {
  id: string;
  status: string;
  content_type: string;
  caption: string;
  hashtags: string[];
  scheduled_for: string | null;
  posted_at: string | null;
  ig_permalink: string | null;
  performance_score: number | null;
  blotato_schedule_id: string | null;
  pillars: { name: string; slug: string } | null;
};

export default function ContentPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState<string>("");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editHashtags, setEditHashtags] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [actioningPostId, setActioningPostId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [queuePaused, setQueuePaused] = useState(false);
  const [pausingQueue, setPausingQueue] = useState(false);

  const load = () => {
    setLoading(true);
    fetch(`/api/posts${filter ? `?status=${filter}` : ""}`)
      .then((r) => r.json())
      .then((d) => {
        setPosts(d.posts ?? []);
        setQueuePaused((d.posts ?? []).some((p: Post) => p.status === "paused"));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const generate = async () => {
    setGenerating(true);
    try {
      const r = await fetch("/api/posts/generate", { method: "POST", body: JSON.stringify({ dry_run: false }) });
      const d = await r.json();
      if (d.status === "failed") alert(`Failed: ${d.error}`);
      load();
    } finally {
      setGenerating(false);
    }
  };

  const startEditCaption = (post: Post) => {
    setEditingPostId(post.id);
    setEditCaption(post.caption);
    setEditHashtags(post.hashtags.join(" "));
  };

  const saveCaption = async () => {
    if (!editingPostId) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/posts/${editingPostId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: editCaption,
          hashtags: editHashtags.split(/\s+/).filter(Boolean),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Failed: ${err.error}`);
        return;
      }
      setEditingPostId(null);
      load();
    } finally {
      setSavingEdit(false);
    }
  };

  const skipPost = async (postId: string) => {
    setActioningPostId(postId);
    try {
      const res = await fetch(`/api/posts/${postId}/skip`, { method: "POST" });
      if (!res.ok) {
        alert("Failed to skip post");
        return;
      }
      load();
    } finally {
      setActioningPostId(null);
    }
  };

  const regeneratePost = async (postId: string) => {
    if (!confirm("This will delete the current post and regenerate it. Continue?")) return;
    setActioningPostId(postId);
    try {
      const res = await fetch(`/api/posts/${postId}/regenerate`, { method: "POST" });
      if (!res.ok) {
        const err = await res.json();
        alert(`Failed: ${err.error}`);
        return;
      }
      load();
    } finally {
      setActioningPostId(null);
    }
  };

  const deletePost = async (postId: string) => {
    setActioningPostId(postId);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Failed to delete post");
        return;
      }
      setDeleteConfirm(null);
      load();
    } finally {
      setActioningPostId(null);
    }
  };

  const toggleQueuePause = async () => {
    setPausingQueue(true);
    try {
      const endpoint = queuePaused ? "/api/posts/resume-all" : "/api/posts/pause-all";
      const res = await fetch(endpoint, { method: "POST" });
      if (!res.ok) {
        alert("Failed to update queue");
        return;
      }
      load();
    } finally {
      setPausingQueue(false);
    }
  };

  return (
    <div>
      {queuePaused && (
        <div className="mb-6 p-4 bg-rust bg-opacity-10 border border-rust rounded-lg">
          <p className="text-sm font-medium text-rust">Queue paused</p>
          <p className="text-xs text-rust text-opacity-80 mt-1">No posts will be published until the queue is resumed.</p>
        </div>
      )}

      <div className="flex items-baseline justify-between mb-8">
        <h2 className="text-2xl font-serif">Content queue</h2>
        <div className="flex gap-2">
          <button
            onClick={toggleQueuePause}
            disabled={pausingQueue}
            className={`text-sm px-4 py-2 rounded-md ${
              queuePaused
                ? "bg-sage text-paper hover:bg-opacity-80"
                : "border border-[rgba(26,26,26,0.15)] text-muted hover:bg-[rgba(26,26,26,0.04)]"
            } disabled:opacity-40`}
          >
            {pausingQueue ? "…" : queuePaused ? "Resume queue" : "Pause queue"}
          </button>
          <button
            onClick={generate}
            disabled={generating}
            className="bg-ink text-paper text-sm px-4 py-2 rounded-md hover:bg-opacity-80 disabled:opacity-40"
          >
            {generating ? "Generating…" : "Generate one now"}
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-6 text-xs">
        {["", "scheduled", "posted", "draft", "failed"].map((s) => (
          <button
            key={s || "all"}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full border ${
              filter === s ? "bg-ink text-paper border-ink" : "border-[rgba(26,26,26,0.15)] text-muted"
            }`}
          >
            {s || "all"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted">No posts yet. Generate one to get started.</p>
      ) : (
        <ul className="space-y-3">
          {posts.map((p) => (
            <li key={p.id} className="border border-[rgba(26,26,26,0.08)] rounded-lg p-4 bg-white">
              <div className="flex items-baseline justify-between mb-2 text-xs">
                <div className="flex gap-3 items-baseline">
                  <StatusBadge status={p.status} />
                  <span className="text-sage uppercase tracking-wide">{p.content_type}</span>
                  {p.pillars && <span className="text-muted">{p.pillars.name}</span>}
                </div>
                <span className="text-muted tabular-nums">
                  {formatDateTime(p.scheduled_for ?? p.posted_at)}
                </span>
              </div>
              <p className="text-sm leading-relaxed">{p.caption}</p>
              {p.performance_score !== null && (
                <p className="text-xs text-muted mt-2">
                  Score: <span className="font-medium text-ink">{(p.performance_score * 100).toFixed(0)}</span>
                </p>
              )}
              {p.ig_permalink && (
                <a href={p.ig_permalink} target="_blank" rel="noopener"
                   className="text-xs text-rust hover:underline mt-1 inline-block">View on Instagram →</a>
              )}

              <div className="flex gap-2 mt-3 text-xs">
                {p.status === "draft" && (
                  <button
                    onClick={() => skipPost(p.id)}
                    disabled={actioningPostId === p.id}
                    className="px-2 py-1 border border-[rgba(26,26,26,0.15)] rounded hover:bg-[rgba(26,26,26,0.04)] disabled:opacity-40"
                  >
                    Skip
                  </button>
                )}
                {["draft", "scheduled"].includes(p.status) && (
                  <>
                    <button
                      onClick={() => startEditCaption(p)}
                      className="px-2 py-1 border border-[rgba(26,26,26,0.15)] rounded hover:bg-[rgba(26,26,26,0.04)]"
                    >
                      Edit caption
                    </button>
                    <button
                      onClick={() => regeneratePost(p.id)}
                      disabled={actioningPostId === p.id}
                      className="px-2 py-1 border border-[rgba(26,26,26,0.15)] rounded hover:bg-[rgba(26,26,26,0.04)] disabled:opacity-40"
                    >
                      Regenerate
                    </button>
                  </>
                )}
                <button
                  onClick={() => setDeleteConfirm(p.id)}
                  className="px-2 py-1 text-rust border border-[rgba(26,26,26,0.15)] rounded hover:bg-rust hover:bg-opacity-10"
                >
                  <Trash2 size={12} className="inline mr-1" />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editingPostId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-lg font-serif">Edit caption</h3>
              <button onClick={() => setEditingPostId(null)} className="text-muted">
                <X size={20} />
              </button>
            </div>

            <div className="mb-4">
              <label className="text-xs uppercase tracking-wide text-muted block mb-1">Caption</label>
              <textarea
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm h-24"
              />
            </div>

            <div className="mb-4">
              <label className="text-xs uppercase tracking-wide text-muted block mb-1">Hashtags</label>
              <input
                type="text"
                value={editHashtags}
                onChange={(e) => setEditHashtags(e.target.value)}
                placeholder="Space-separated hashtags"
                className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setEditingPostId(null)}
                className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.15)] rounded text-sm hover:bg-[rgba(26,26,26,0.04)]"
              >
                Cancel
              </button>
              <button
                onClick={saveCaption}
                disabled={savingEdit}
                className="flex-1 px-3 py-2 bg-ink text-paper rounded text-sm hover:bg-opacity-80 disabled:opacity-40"
              >
                {savingEdit ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-serif mb-2">Delete post?</h3>
            <p className="text-sm text-muted mb-6">This action cannot be undone.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.15)] rounded text-sm hover:bg-[rgba(26,26,26,0.04)]"
              >
                Cancel
              </button>
              <button
                onClick={() => deletePost(deleteConfirm)}
                className="flex-1 px-3 py-2 bg-rust text-paper rounded text-sm hover:opacity-80"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colour =
    status === "posted" ? "bg-sage text-paper"
    : status === "scheduled" ? "bg-warmth text-ink"
    : status === "failed" ? "bg-rust text-paper"
    : "bg-[rgba(26,26,26,0.08)] text-ink";
  return <span className={`px-2 py-0.5 rounded text-xs uppercase tracking-wide ${colour}`}>{status}</span>;
}
