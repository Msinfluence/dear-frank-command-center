"use client";
import { useState, useEffect, useRef } from "react";
import { Image, Trash2, X } from "lucide-react";
import type { FrankPhoto } from "@/lib/db/types";

export default function PhotosPage() {
  const [photos, setPhotos] = useState<FrankPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState<"all" | "available" | "used" | "never-used">("all");
  const [editingPhoto, setEditingPhoto] = useState<FrankPhoto | null>(null);
  const [editTags, setEditTags] = useState<string>("");
  const [editCaption, setEditCaption] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPhotos = async () => {
    setLoading(true);
    try {
      let url = "/api/photos";
      if (filter === "available") url += "?available=true";
      else if (filter === "used") url += "?used=true";
      else if (filter === "never-used") url += "?used=false";

      const res = await fetch(url);
      const data = await res.json();
      setPhotos(data.photos ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPhotos();
  }, [filter]);

  const handleUpload = async (files: FileList) => {
    if (!files.length) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("files", f));

      const res = await fetch("/api/photos", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Upload failed: ${err.error}`);
        return;
      }
      loadPhotos();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openEditModal = (photo: FrankPhoto) => {
    setEditingPhoto(photo);
    setEditTags(photo.tags.join(", "));
    setEditCaption(photo.caption_hint ?? "");
  };

  const saveEdit = async () => {
    if (!editingPhoto) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/photos/${editingPhoto.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tags: editTags.split(",").map((t) => t.trim()).filter(Boolean),
          caption_hint: editCaption,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Save failed: ${err.error}`);
        return;
      }
      setEditingPhoto(null);
      loadPhotos();
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleAvailable = async (photoId: string, currentAvailable: boolean) => {
    try {
      const res = await fetch(`/api/photos/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_available: !currentAvailable }),
      });
      if (!res.ok) {
        alert("Failed to update availability");
        return;
      }
      loadPhotos();
    } catch (e) {
      alert("Error updating photo");
    }
  };

  const deletePhoto = async (photoId: string) => {
    try {
      const res = await fetch(`/api/photos/${photoId}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Failed to delete photo");
        return;
      }
      setDeleteConfirm(null);
      loadPhotos();
    } catch (e) {
      alert("Error deleting photo");
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer?.files) {
      handleUpload(e.dataTransfer.files);
    }
  };

  const filteredPhotos = photos;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-8">
        <h2 className="text-2xl font-serif">Frank photo library</h2>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="bg-ink text-paper text-sm px-4 py-2 rounded-md hover:bg-opacity-80 disabled:opacity-40 flex items-center gap-2"
        >
          <Image size={16} />
          {uploading ? "Uploading…" : "Add photos"}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => e.currentTarget.files && handleUpload(e.currentTarget.files)}
      />

      <div className="flex gap-2 mb-6 text-xs">
        {(["all", "available", "used", "never-used"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full border transition-colors ${
              filter === f ? "bg-ink text-paper border-ink" : "border-[rgba(26,26,26,0.15)] text-muted hover:border-muted"
            }`}
          >
            {f === "all" ? "All photos" : f === "available" ? "Available" : f === "used" ? "Used recently" : "Never used"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : filteredPhotos.length === 0 ? (
        <div
          className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
            dragActive ? "border-warmth bg-warmth bg-opacity-10" : "border-[rgba(26,26,26,0.1)]"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <p className="text-muted mb-3">No photos yet. Frank needs his spotlight.</p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-rust text-sm font-medium hover:underline"
          >
            Upload photos →
          </button>
        </div>
      ) : (
        <div
          className="grid grid-cols-3 gap-4"
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {filteredPhotos.map((photo) => (
            <div key={photo.id} className="bg-white rounded-lg border border-[rgba(26,26,26,0.08)] overflow-hidden hover:shadow-md transition-shadow">
              <div className="aspect-square bg-[rgba(26,26,26,0.05)] relative overflow-hidden cursor-pointer">
                {photo.public_url && (
                  <img
                    src={photo.public_url}
                    alt="frank photo"
                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                  />
                )}
                {!photo.is_available && (
                  <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                    <span className="text-white text-xs font-medium">Unavailable</span>
                  </div>
                )}
              </div>
              <div className="p-3 text-xs">
                {photo.tags.length > 0 && (
                  <div className="flex gap-1 flex-wrap mb-2">
                    {photo.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="bg-[rgba(26,26,26,0.08)] px-2 py-0.5 rounded text-muted">
                        {tag}
                      </span>
                    ))}
                    {photo.tags.length > 2 && <span className="text-muted">+{photo.tags.length - 2}</span>}
                  </div>
                )}
                <p className="text-muted text-xs mb-2">
                  Used {photo.used_count}x {photo.last_used_at ? `• ${new Date(photo.last_used_at).toLocaleDateString()}` : "• never"}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(photo)}
                    className="flex-1 px-2 py-1 rounded text-ink border border-[rgba(26,26,26,0.15)] hover:bg-[rgba(26,26,26,0.04)] transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => toggleAvailable(photo.id, photo.is_available)}
                    className={`flex-1 px-2 py-1 rounded text-xs transition-colors ${
                      photo.is_available
                        ? "bg-sage text-paper hover:opacity-80"
                        : "border border-[rgba(26,26,26,0.15)] text-muted hover:bg-[rgba(26,26,26,0.04)]"
                    }`}
                  >
                    {photo.is_available ? "Available" : "Unavailable"}
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(photo.id)}
                    className="px-2 py-1 rounded text-rust border border-[rgba(26,26,26,0.15)] hover:bg-rust hover:bg-opacity-10 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingPhoto && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-lg font-serif">Edit photo</h3>
              <button onClick={() => setEditingPhoto(null)} className="text-muted">
                <X size={20} />
              </button>
            </div>

            {editingPhoto.public_url && (
              <img
                src={editingPhoto.public_url}
                alt="photo"
                className="w-full h-32 object-cover rounded-lg mb-4"
              />
            )}

            <div className="mb-4">
              <label className="text-xs uppercase tracking-wide text-muted block mb-1">Tags</label>
              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder="e.g. sleeping, park, close-up"
                className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
              />
            </div>

            <div className="mb-4">
              <label className="text-xs uppercase tracking-wide text-muted block mb-1">Caption hint</label>
              <textarea
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder="What makes this photo special?"
                className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm h-20"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setEditingPhoto(null)}
                className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.15)] rounded text-sm hover:bg-[rgba(26,26,26,0.04)]"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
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
            <h3 className="text-lg font-serif mb-2">Delete photo?</h3>
            <p className="text-sm text-muted mb-6">This action cannot be undone.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.15)] rounded text-sm hover:bg-[rgba(26,26,26,0.04)]"
              >
                Cancel
              </button>
              <button
                onClick={() => deletePhoto(deleteConfirm)}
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
