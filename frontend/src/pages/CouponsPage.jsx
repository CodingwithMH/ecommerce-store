import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { 
  fetchAllCoupons, 
  createCoupon, 
  updateCoupon, 
  deleteCoupon 
} from "../store/coupons/couponSlice";

const emptyForm = {
  code: "",
  description: "",
  discount_type: "percentage",
  value: "",
  min_order_total: "",
  usage_limit: "",
  expires_at: "",
  is_active: true,
};

const money = (n) => `$${Number(n).toFixed(2)}`;

function formatValue(c) {
  return c.discount_type === "percentage" ? `${Number(c.value)}%` : money(c.value);
}

export default function CouponsPage() {
  const dispatch = useDispatch();
  
  const { coupons, loading } = useSelector((state) => state.coupons);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    dispatch(fetchAllCoupons());
  }, [dispatch]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description || "",
      discount_type: c.discount_type,
      value: c.value,
      min_order_total: c.min_order_total || "",
      usage_limit: c.usage_limit ?? "",
      expires_at: c.expires_at ? c.expires_at.slice(0, 10) : "",
      is_active: c.is_active,
    });
    setErrors({});
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.code) nextErrors.code = "Code is required.";
    if (form.value === "" || Number(form.value) <= 0)
      nextErrors.value = "Enter a value greater than 0.";
    if (Object.keys(nextErrors).length) return setErrors(nextErrors);

    const payload = {
      code: form.code.toUpperCase(),
      description: form.description || null,
      discount_type: form.discount_type,
      value: Number(form.value),
      min_order_total: form.min_order_total === "" ? 0 : Number(form.min_order_total),
      usage_limit: form.usage_limit === "" ? null : Number(form.usage_limit),
      expires_at: form.expires_at || null,
      is_active: form.is_active,
    };

    if (editing) {
      dispatch(updateCoupon({ id: editing.id, couponData: payload })).then((res) => {
        if (!res.error) setModalOpen(false);
      });
    } else {
      dispatch(createCoupon(payload)).then((res) => {
        if (!res.error) setModalOpen(false);
      });
    }
  };

  const confirmDelete = () => {
    if (toDelete) {
      dispatch(deleteCoupon(toDelete.id)).then(() => {
        setToDelete(null);
      });
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header Section */}
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Coupons</h1>
          <p className="text-sm text-gray-500">Discount codes applied at checkout.</p>
        </div>
        <button 
          onClick={openCreate}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded shadow transition-colors text-sm"
        >
          New coupon
        </button>
      </header>

      {/* Main Table Container */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-600">
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Value</th>
                <th className="px-6 py-3">Min. order</th>
                <th className="px-6 py-3">Usage</th>
                <th className="px-6 py-3">Expires</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading && coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    Loading coupons…
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No coupons found. Create a new one to get started.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm font-semibold text-gray-900">{c.code}</td>
                    <td className="px-6 py-4 font-medium text-gray-800">{formatValue(c)}</td>
                    <td className="px-6 py-4 text-gray-500">
                      {c.min_order_total > 0 ? money(c.min_order_total) : "—"}
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {c.used_count ?? 0}
                      {c.usage_limit ? ` / ${c.usage_limit}` : " / ∞"}
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {c.expires_at ? new Date(c.expires_at).toLocaleDateString() : "Never"}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wide ${
                        c.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                      }`}>
                        {c.is_active ? "active" : "inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => openEdit(c)}
                          className="border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs px-3 py-1.5 rounded transition-colors font-medium"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => setToDelete(c)}
                          className="bg-red-50 text-red-600 hover:bg-red-100 text-xs px-3 py-1.5 rounded transition-colors font-medium"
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
      </div>

      {/* Tailwind Managed Modal Component */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={() => setModalOpen(false)}></div>
          <div className="relative w-full max-w-2xl transform overflow-hidden rounded-lg bg-white p-6 shadow-xl transition-all border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">{editing ? "Edit Coupon" : "New Coupon"}</h3>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input
                    type="text"
                    className={`w-full px-3 py-2 border rounded-md text-sm outline-none focus:ring-2 uppercase ${
                      errors.code ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-blue-100 focus:border-blue-500"
                    }`}
                    placeholder="E.g., SUMMER50"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                  />
                  {errors.code ? <p className="text-red-500 text-xs mt-1">{errors.code}</p> : <p className="text-gray-400 text-xs mt-1">Converted to uppercase automatically.</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    value={form.discount_type}
                    onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
                  >
                    <option value="percentage">Percentage off</option>
                    <option value="flat">Flat amount off</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                ></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {form.discount_type === "percentage" ? "Value (%) *" : "Value ($) *"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className={`w-full px-3 py-2 border rounded-md text-sm outline-none focus:ring-2 ${
                      errors.value ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-blue-100 focus:border-blue-500"
                    }`}
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                  />
                  {errors.value && <p className="text-red-500 text-xs mt-1">{errors.value}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min. Order Total</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    value={form.min_order_total}
                    onChange={(e) => setForm({ ...form, min_order_total: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    value={form.usage_limit}
                    onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                  />
                  <p className="text-gray-400 text-xs mt-1">Leave blank for unlimited</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expires On</label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    value={form.expires_at}
                    onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    value={String(form.is_active)}
                    onChange={(e) => setForm({ ...form, is_active: e.target.value === "true" })}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
                >
                  {loading ? "Saving…" : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tailwind Managed Confirmation Dialog */}
      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setToDelete(null)}></div>
          <div className="relative w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-xl transition-all border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Coupon</h3>
            <p className="text-sm text-gray-500 mb-5">
              Are you sure you want to delete <span className="font-semibold font-mono text-gray-900">"{toDelete.code}"</span>? 
              Orders that already used it will keep their recorded discount.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setToDelete(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={loading}
                className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 disabled:bg-red-400 transition-colors"
              >
                {loading ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}