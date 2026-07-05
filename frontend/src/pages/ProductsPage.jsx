import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import Pagination from "../components/Pagination";

import { fetchAllProductsAdmin, createProduct, deleteProduct } from "../store/product/productSlice";
import { fetchVendors } from "../store/vendors/vendorSlice"; 

const emptyForm = { vendor_id: "", title: "", slug: "", description: "", base_price: "" };
const money = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function ProductsPage() {
  const dispatch = useDispatch();

  // Redux Global States
  const { adminProducts, loading } = useSelector((state) => state.products || { adminProducts: [], loading: false });
  const { vendors } = useSelector((state) => state.vendors || { vendors: [] });

  // Local Component UI & Form States
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const limit = 20;

  // Normalize fallback structures: handles raw array arrays as well as pagination object structures safely
  const adminProductsList = Array.isArray(adminProducts) 
    ? adminProducts 
    : (adminProducts?.products || []);

  // Fetch vendors once on mount
  useEffect(() => {
    dispatch(fetchVendors());
  }, [dispatch]);

  // Handle server-side data fetching triggered by pagination changes
  useEffect(() => {
    dispatch(fetchAllProductsAdmin({ search, page, limit }));
  }, [dispatch, page, limit]);

  const runSearch = (e) => {
    e.preventDefault();
    setPage(1);
    dispatch(fetchAllProductsAdmin({ search, page: 1, limit }));
  };

  const openCreate = () => {
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.vendor_id) nextErrors.vendor_id = "Vendor is required.";
    if (!form.title) nextErrors.title = "Title is required.";
    if (!form.slug) nextErrors.slug = "Slug is required.";
    if (form.base_price === "" || Number(form.base_price) < 0)
      nextErrors.base_price = "Enter a valid price.";
    if (Object.keys(nextErrors).length) return setErrors(nextErrors);

    setSaving(true);
    try {
      await dispatch(
        createProduct({ ...form, base_price: Number(form.base_price) })
      ).unwrap();
      setModalOpen(false);
      dispatch(fetchAllProductsAdmin({ search, page, limit }));
    } catch (err) {
      if (err?.includes?.("slug") || err?.status === 409) {
        setErrors({ slug: "Slug or SKU already exists." });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivateClick = (product) => {
    Swal.fire({
      title: "Deactivate product",
      text: `Deactivate "${product.title}"? It will be hidden from the storefront but its order history stays intact.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444", 
      cancelButtonColor: "#6b7280",  
      confirmButtonText: "Deactivate",
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        try {
          await dispatch(deleteProduct(product.id || product._id)).unwrap();
          dispatch(fetchAllProductsAdmin({ search, page, limit }));
          return true;
        } catch (err) {
          Swal.showValidationMessage(`Action failed: ${err}`);
        }
      }
    });
  };

  return (
    <div className="p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Products</h1>
          <p className="text-sm text-ink-soft">Everything for sale, active or not.</p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 transition shadow-sm"
        >
          New product
        </button>
      </header>

      <form onSubmit={runSearch} className="mb-4 flex gap-2">
        <input
          type="text"
          placeholder="Search by title, slug, or ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
        />
        <button
          type="submit"
          className="px-4 py-1.5 border border-gray-300 rounded text-sm font-medium bg-white hover:bg-gray-50 text-gray-700 transition"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Vendor</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Variants</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {loading && adminProductsList.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">
                  Loading products…
                </td>
              </tr>
            ) : adminProductsList.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">
                  No products match. Try a different search or create one.
                </td>
              </tr>
            ) : (
              adminProductsList.map((p) => (
                <tr key={p.id || p._id} className="border-b border-line last:border-0 hover:bg-paper/40">
                  <td className="px-4 py-3">
                    <Link to={`/products/${p.id || p._id}`} className="font-medium text-ink hover:text-accent">
                      {p.title}
                    </Link>
                    <div className="font-mono-data text-xs text-ink-soft">{p.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{p.vendor_name || "N/A"}</td>
                  <td className="px-4 py-3 font-mono-data">{money(p.base_price)}</td>
                  <td className="px-4 py-3 font-mono-data">{p.total_stock ?? 0}</td>
                  <td className="px-4 py-3 font-mono-data">{p.variant_count ?? 0}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize border ${
                      p.is_active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-800 border-gray-200'
                    }`}>
                      {p.is_active ? "active" : "inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link to={`/admin/products/${p.id || p._id}`}>
                        <button className="px-2.5 py-1 border border-gray-300 bg-white text-gray-700 rounded text-xs font-medium hover:bg-gray-50 transition">
                          Manage
                        </button>
                      </Link>
                      {p.is_active && (
                        <button
                          onClick={() => handleDeactivateClick(p)}
                          className="px-2.5 py-1 border border-red-200 bg-red-50 text-red-600 rounded text-xs font-medium hover:bg-red-100 transition"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination page={page} limit={limit} count={adminProductsList.length} onPage={setPage} />
      </div>

      {/* Product Creator Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full overflow-hidden border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">New product</h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
            </div>
            
            <form onSubmit={submit}>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Vendor *</label>
                  <select
                    value={form.vendor_id}
                    onChange={(e) => setForm({ ...form, vendor_id: e.target.value })}
                    className={`w-full px-3 py-1.5 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white ${
                      errors.vendor_id ? 'border-red-400' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select a vendor…</option>
                    {vendors?.map((v) => (
                      <option key={v.id || v._id} value={v.id || v._id}>{v.name}</option>
                    ))}
                  </select>
                  {errors.vendor_id && <p className="text-xs text-red-500 mt-1">{errors.vendor_id}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Title *</label>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className={`w-full px-3 py-1.5 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white ${
                        errors.title ? 'border-red-400' : 'border-gray-300'
                      }`}
                    />
                    {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Slug *</label>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      className={`w-full px-3 py-1.5 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white ${
                        errors.slug ? 'border-red-400' : 'border-gray-300'
                      }`}
                    />
                    {errors.slug && <p className="text-xs text-red-500 mt-1">{errors.slug}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Base price *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.base_price}
                    onChange={(e) => setForm({ ...form, base_price: e.target.value })}
                    className={`w-full px-3 py-1.5 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white ${
                      errors.base_price ? 'border-red-400' : 'border-gray-300'
                    }`}
                  />
                  {errors.base_price && <p className="text-xs text-red-500 mt-1">{errors.base_price}</p>}
                </div>

                <p className="text-xs text-ink-soft italic pt-1">
                  Variants, images, and category tags are added from the product's detail page after it's created.
                </p>
              </div>

              <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-1.5 border border-gray-300 rounded text-sm font-medium bg-white hover:bg-gray-50 text-gray-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 transition"
                >
                  {saving ? "Creating…" : "Create product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}