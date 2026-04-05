// Products management page
// List, create, edit, toggle active status

"use client";

import { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/lib/db/types";
import { X } from "lucide-react";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    pricePounds: "",
    productType: "digital" as "digital" | "physical" | "subscription",
  });

  // Load products
  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []))
      .finally(() => setLoading(false));
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      slug: "",
      description: "",
      pricePounds: "",
      productType: "digital",
    });
    setEditingId(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (product: Product) => {
    setFormData({
      name: product.name,
      slug: product.slug,
      description: product.description || "",
      pricePounds: (product.price_cents / 100).toString(),
      productType: product.product_type,
    });
    setEditingId(product.id);
    setShowModal(true);
  };

  const saveProduct = async () => {
    if (!formData.name.trim() || !formData.slug.trim() || !formData.pricePounds) {
      alert("Name, slug, and price are required");
      return;
    }

    setSaving(true);
    try {
      const method = editingId ? "PATCH" : "POST";
      const url = editingId ? `/api/products/${editingId}` : "/api/products";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug,
          description: formData.description || null,
          price_cents: Math.round(parseFloat(formData.pricePounds) * 100),
          product_type: formData.productType,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(`Failed: ${err.error}`);
        return;
      }

      const data = await res.json();

      if (editingId) {
        setProducts(products.map((p) => (p.id === editingId ? data.product : p)));
      } else {
        setProducts([data.product, ...products]);
      }

      setShowModal(false);
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (product: Product) => {
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          is_active: !product.is_active,
        }),
      });

      if (!res.ok) {
        alert("Failed to update product");
        return;
      }

      const data = await res.json();
      setProducts(products.map((p) => (p.id === product.id ? data.product : p)));
    } catch (error) {
      alert(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-baseline justify-between mb-8">
        <h2 className="text-2xl font-serif">Products</h2>
        <button
          onClick={openCreate}
          className="bg-ink text-paper text-sm px-4 py-2 rounded-md hover:bg-opacity-80"
        >
          Create product
        </button>
      </div>

      {/* Products list */}
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : products.length === 0 ? (
        <div className="border border-dashed border-[rgba(26,26,26,0.15)] rounded-lg p-8 text-center">
          <p className="text-sm text-muted">No products yet.</p>
        </div>
      ) : (
        <div className="border border-[rgba(26,26,26,0.08)] rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(26,26,26,0.08)] bg-[rgba(26,26,26,0.02)]">
                <th className="px-4 py-3 text-left font-medium text-muted">Name</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Slug</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Type</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Price</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Status</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-[rgba(26,26,26,0.08)] hover:bg-[rgba(26,26,26,0.02)]">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-ink">{product.name}</p>
                      {product.description && (
                        <p className="text-xs text-muted line-clamp-2">{product.description}</p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted font-mono">{product.slug}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="px-2 py-1 bg-warmth bg-opacity-20 text-rust rounded uppercase tracking-wide">
                      {product.product_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">{formatCurrency(product.price_cents, "gbp")}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(product)}
                      className={`text-xs px-2 py-1 rounded ${
                        product.is_active
                          ? "bg-sage bg-opacity-20 text-sage cursor-pointer hover:bg-opacity-30"
                          : "bg-[rgba(26,26,26,0.08)] text-muted cursor-pointer hover:bg-[rgba(26,26,26,0.12)]"
                      }`}
                    >
                      {product.is_active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <button
                      onClick={() => openEdit(product)}
                      className="px-2 py-1 border border-[rgba(26,26,26,0.15)] rounded hover:bg-[rgba(26,26,26,0.04)]"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-lg font-serif">
                {editingId ? "Edit product" : "Create product"}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-muted">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              {/* Name */}
              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                  placeholder="e.g. Memorial Keepsake Box"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm font-mono"
                  placeholder="e.g. memorial-keepsake-box"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm h-20"
                  placeholder="A brief description of the product"
                />
              </div>

              {/* Price */}
              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">
                  Price (£)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.pricePounds}
                  onChange={(e) => setFormData({ ...formData, pricePounds: e.target.value })}
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                  placeholder="e.g. 29.99"
                />
              </div>

              {/* Product type */}
              <div>
                <label className="text-xs uppercase tracking-wide text-muted block mb-1">
                  Product Type
                </label>
                <select
                  value={formData.productType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      productType: e.target.value as "digital" | "physical" | "subscription",
                    })
                  }
                  className="w-full px-3 py-2 border border-[rgba(26,26,26,0.1)] rounded text-sm"
                >
                  <option value="digital">Digital</option>
                  <option value="physical">Physical</option>
                  <option value="subscription">Subscription</option>
                </select>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-3 py-2 border border-[rgba(26,26,26,0.15)] rounded text-sm hover:bg-[rgba(26,26,26,0.04)]"
              >
                Cancel
              </button>
              <button
                onClick={saveProduct}
                disabled={saving}
                className="flex-1 px-3 py-2 bg-ink text-paper rounded text-sm hover:bg-opacity-80 disabled:opacity-40"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
