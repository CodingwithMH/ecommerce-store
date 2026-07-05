import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

import { 
  fetchProductById, 
  updateProduct,
  createVariant,
  updateVariant,
  deleteVariant,
  addProductImage,
  deleteProductImage,
  // --- Newly added imports from your slice updates ---
  assignCategoryToProduct,
  deleteProductCategory
} from "../store/product/productSlice"; 
import { fetchCategories } from "../store/category/categorySlice";

const money = (n) => `$${Number(n).toFixed(2)}`;
const emptyVariant = { sku: "", size: "", color: "", material: "", price: "", stock: 0 };

export default function ProductDetailPage() {
  const dispatch = useDispatch();
  const { id } = useParams();

  // Extract variables from Redux Store state engines
  const { selectedProduct: product, loading } = useSelector((state) => state.products);
  const [allCategories, setAllCategories] = useState([]);

  // Product edit modal toggle states
  const [editingProduct, setEditingProduct] = useState(false);
  const [productForm, setProductForm] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Variants modal toggle states
  const [variantModal, setVariantModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null);
  const [variantForm, setVariantForm] = useState(emptyVariant);
  const [savingVariant, setSavingVariant] = useState(false);

  // Images state triggers
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  // Category tracking variables
  const [assigningCategory, setAssigningCategory] = useState("");

  useEffect(() => {
    dispatch(fetchProductById(id));
    dispatch(fetchCategories())
      .unwrap()
      .then(({ categories }) => setAllCategories(categories))
      .catch(() => {});
  }, [dispatch, id]);

  if (loading && !product) return <p className="text-sm text-gray-500">Loading product…</p>;
  if (!product) return <p className="text-sm text-rose-600">Product not found.</p>;

  // ---- product edit ----
  const openProductEdit = () => {
    setProductForm({
      title: product.title,
      slug: product.slug,
      description: product.description || "",
      base_price: product.base_price,
      is_active: product.is_active,
    });
    setEditingProduct(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    dispatch(updateProduct({ id, productData: productForm }))
      .unwrap()
      .then(() => {
        setEditingProduct(false);
      })
      .catch((err) => {
        toast.error(err || "Failed to update product");
      })
      .finally(() => {
        setSavingProduct(false);
      });
  };

  // ---- variants ----
  const openVariantCreate = () => {
    setEditingVariant(null);
    setVariantForm(emptyVariant);
    setVariantModal(true);
  };

  const openVariantEdit = (v) => {
    setEditingVariant(v);
    setVariantForm({
      sku: v.sku,
      size: v.size || "",
      color: v.color || "",
      material: v.material || "",
      price: v.price,
      stock: v.stock,
    });
    setVariantModal(true);
  };

  const saveVariant = async (e) => {
    e.preventDefault();
    if (!variantForm.sku || variantForm.price === "") {
      toast.error("SKU and price are required.");
      return;
    }
    setSavingVariant(true);

    const payload = { 
      ...variantForm, 
      price: Number(variantForm.price), 
      stock: Number(variantForm.stock) 
    };

    const action = editingVariant
      ? updateVariant({ productId: id, variantId: editingVariant.id, variantData: payload })
      : createVariant({ productId: id, variantData: payload });

    dispatch(action)
      .unwrap()
      .then(() => {
        setVariantModal(false);
      })
      .catch((err) => {
        toast.error(err === 409 ? "That SKU already exists." : err);
      })
      .finally(() => {
        setSavingVariant(false);
      });
  };

  const handleDeleteVariantClick = (v) => {
    Swal.fire({
      title: "Delete variant",
      text: `Deactivate SKU "${v.sku}"? It will no longer be purchasable.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Delete",
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        try {
          await dispatch(deleteVariant({ productId: id, variantId: v.id })).unwrap();
          return true;
        } catch (err) {
          Swal.showValidationMessage(`Delete failed: ${err}`);
        }
      }
    });
  };

  // ---- images ----
  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const formData = new FormData();
    formData.append("image", file);
    formData.append("is_primary", String((product.images || []).length === 0));

    dispatch(addProductImage({ productId: id, imageFormData: formData }))
      .unwrap()
      .catch((err) => {
        toast.error(err || "Image upload failed");
      })
      .finally(() => {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      });
  };

  const handleDeleteImageClick = (img) => {
    Swal.fire({
      title: "Delete image",
      text: "This image will be removed permanently.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Delete",
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        try {
          await dispatch(deleteProductImage({ productId: id, imageId: img.id })).unwrap();
          return true;
        } catch (err) {
          Swal.showValidationMessage(`Removal failed: ${err}`);
        }
      }
    });
  };

  // ---- categories (Refactored to cleanly use updated Redux slice handlers) ----
  const assignCategory = async () => {
    if (!assigningCategory) return;
    
    dispatch(assignCategoryToProduct({ productId: id, categoryId: assigningCategory }))
      .unwrap()
      .then(() => {
        setAssigningCategory("");
      })
      .catch((err) => {
        toast.error(err || "Failed to assign category");
      });
  };

  const removeCategory = async (categoryId) => {
    dispatch(deleteProductCategory({ productId: id, categoryId }))
      .unwrap()
      .catch((err) => {
        toast.error(err || "Failed to remove category");
      });
  };

  const unassignedCategories = allCategories.filter(
    (c) => !(product.categories || []).some((pc) => pc.id === c.id)
  );

  return (
    <div className="max-w-4xl p-6">
      <Link to="/admin/products" className="mb-4 inline-block text-xs text-gray-500 hover:text-blue-600">
        ← Back to products
      </Link>

      <header className="mb-6 flex items-start justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <h1 className="text-lg font-semibold text-gray-900">{product.title}</h1>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize border ${
              product.is_active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-800 border-gray-200'
            }`}>
              {product.is_active ? "active" : "inactive"}
            </span>
          </div>
          <p className="font-mono text-sm text-gray-500">{product.slug}</p>
        </div>
        <button
          onClick={openProductEdit}
          className="px-4 py-1.5 border border-gray-300 rounded text-sm font-medium bg-white hover:bg-gray-50 transition"
        >
          Edit details
        </button>
      </header>

      <section className="mb-6 grid grid-cols-3 gap-4">
        <div className="rounded border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs text-gray-500">Vendor</p>
          <p className="text-sm font-medium text-gray-900">{product.vendor_name}</p>
        </div>
        <div className="rounded border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs text-gray-500">Base price</p>
          <p className="font-mono text-sm font-medium text-gray-900">{money(product.base_price)}</p>
        </div>
        <div className="rounded border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs text-gray-500">Rating</p>
          <p className="text-sm font-medium text-gray-900">
            {product.avg_rating || "—"} ({product.review_count} reviews)
          </p>
        </div>
      </section>

      {product.description && (
        <p className="mb-8 text-sm text-gray-600 leading-relaxed">{product.description}</p>
      )}

      {/* Categories */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Categories</h2>
        <div className="mb-3 flex flex-wrap gap-2">
          {(product.categories || []).length === 0 && (
            <p className="text-sm text-gray-400">No categories assigned.</p>
          )}
          {(product.categories || []).map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-800"
            >
              {c.name || `ID: ${c.id}`}
              <button
                onClick={() => removeCategory(c.id)}
                aria-label={`Remove category`}
                className="text-gray-400 hover:text-rose-600 font-bold ml-1"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <select
            className="max-w-xs px-3 py-1.5 border border-gray-300 rounded text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            value={assigningCategory}
            onChange={(e) => setAssigningCategory(e.target.value)}
          >
            <option value="">Add a category…</option>
            {unassignedCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button
            onClick={assignCategory}
            disabled={!assigningCategory}
            className="px-4 py-1.5 border border-gray-300 rounded text-sm font-medium bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            Add
          </button>
        </div>
      </section>

      {/* Images */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Images</h2>
          <div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" id="image-upload" />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-3 py-1 bg-white border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 disabled:bg-gray-100 transition"
            >
              {uploading ? "Uploading…" : "Upload image"}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {(product.images || []).length === 0 && (
            <p className="col-span-4 text-sm text-gray-400">No images uploaded yet.</p>
          )}
          {(product.images || []).map((img) => (
            <div key={img.id} className="group relative overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
              <img src={img.url} alt={img.alt_text || product.title} className="aspect-square w-full object-cover" />
              {img.is_primary && (
                <span className="absolute left-1.5 top-1.5 inline-flex items-center rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                  primary
                </span>
              )}
              <button
                onClick={() => handleDeleteImageClick(img)}
                className="absolute right-1.5 top-1.5 rounded bg-white/90 px-1.5 py-0.5 text-xs text-rose-600 opacity-0 group-hover:opacity-100 transition shadow"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Variants */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Variants</h2>
          <button
            onClick={openVariantCreate}
            className="px-3 py-1 bg-white border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 transition"
          >
            Add variant
          </button>
        </div>
        <div className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/70 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-2.5 font-medium">SKU</th>
                <th className="px-4 py-2.5 font-medium">Size / Color / Material</th>
                <th className="px-4 py-2.5 font-medium">Price</th>
                <th className="px-4 py-2.5 font-medium">Stock</th>
                <th className="px-4 py-2.5 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {(product.variants || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                    No variants yet — add one to let this product be purchased.
                  </td>
                </tr>
              ) : (
                product.variants.map((v) => (
                  <tr key={v.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/20">
                    <td className="px-4 py-2.5 font-mono text-gray-900">{v.sku}</td>
                    <td className="px-4 py-2.5 text-gray-500">
                      {[v.size, v.color, v.material].filter(Boolean).join(" / ") || "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-gray-900">{money(v.price)}</td>
                    <td className="px-4 py-2.5 font-mono">
                      {v.stock === 0 ? <span className="text-rose-600 font-semibold">0</span> : v.stock}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openVariantEdit(v)}
                          className="px-2 py-1 border border-gray-300 bg-white text-gray-700 rounded text-xs hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteVariantClick(v)}
                          className="px-2 py-1 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Product Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full overflow-hidden border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Edit product details</h3>
              <button onClick={() => setEditingProduct(false)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
            </div>
            
            <form onSubmit={saveProduct}>
              <div className="p-5 space-y-4">
                {productForm && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Title</label>
                        <input
                          type="text"
                          value={productForm.title}
                          onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Slug</label>
                        <input
                          type="text"
                          value={productForm.slug}
                          onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                      <textarea
                        rows={3}
                        value={productForm.description}
                        onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Base price</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={productForm.base_price}
                          onChange={(e) => setProductForm({ ...productForm, base_price: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
                        <select
                          value={String(productForm.is_active)}
                          onChange={(e) => setProductForm({ ...productForm, is_active: e.target.value === "true" })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                        >
                          <option value="true">Active</option>
                          <option value="false">Inactive</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(false)}
                  className="px-4 py-1.5 border border-gray-300 rounded text-sm font-medium bg-white hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 transition"
                >
                  {savingProduct ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Variant Input Modal */}
      {variantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full overflow-hidden border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">{editingVariant ? "Edit variant" : "Add variant"}</h3>
              <button onClick={() => setVariantModal(false)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
            </div>
            
            <form onSubmit={saveVariant}>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={variantForm.sku}
                    onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Size</label>
                    <input
                      type="text"
                      value={variantForm.size}
                      onChange={(e) => setVariantForm({ ...variantForm, size: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Color</label>
                    <input
                      type="text"
                      value={variantForm.color}
                      onChange={(e) => setVariantForm({ ...variantForm, color: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Material</label>
                    <input
                      type="text"
                      value={variantForm.material}
                      onChange={(e) => setVariantForm({ ...variantForm, material: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={variantForm.price}
                      onChange={(e) => setVariantForm({ ...variantForm, price: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Stock</label>
                    <input
                      type="number"
                      min="0"
                      value={variantForm.stock}
                      onChange={(e) => setVariantForm({ ...variantForm, stock: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    />
                  </div>
                </div>
              </div>
              <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVariantModal(false)}
                  className="px-4 py-1.5 border border-gray-300 rounded text-sm font-medium bg-white hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVariant}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 transition"
                >
                  {savingVariant ? "Saving…" : "Save variant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}