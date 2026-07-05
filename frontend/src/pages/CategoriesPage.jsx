import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from "../store/category/categorySlice"; // Adjust path to match your store layout

const emptyForm = { name: "", slug: "", parent_id: "" };

export default function CategoriesPage() {
  const dispatch = useDispatch();
  
  // Connect to Redux global category state
  const { categories, loading } = useSelector((state) => state.category);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // category being edited, or null for create
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // Dispatch initial load to Redux store instead of a local async function
  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, parent_id: cat.parent_id || "" });
    setErrors({});
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.slug) {
      setErrors({
        name: !form.name ? "Name is required." : undefined,
        slug: !form.slug ? "Slug is required." : undefined,
      });
      return;
    }
    
    setSaving(true);
    const payload = { name: form.name, slug: form.slug, parent_id: form.parent_id || null };
    
    try {
      if (editing) {
        // Redux action updates state & handles success alerts automatically
        await dispatch(updateCategory({ id: editing.id, categoryData: payload })).unwrap();
      } else {
        await dispatch(createCategory(payload)).unwrap();
      }
      setModalOpen(false);
    } catch (err) {
      // Check if error is related to slug conflicts
      if (err?.includes?.("slug") || err?.status === 409) {
        setErrors({ slug: "That slug is already taken." });
      }
    } finally {
      setSaving(false);
    }
  };

  // SweetAlert2 Confirmation Dialog Trigger integrated with Redux action
  const handleDeleteClick = (cat) => {
    Swal.fire({
      title: "Delete category?",
      text: `Delete "${cat.name}"? Products already assigned to it will keep their other categories.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444", // Tailwind red-500
      cancelButtonColor: "#6b7280",  // Tailwind gray-500
      confirmButtonText: "Yes, delete it!",
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        try {
          // Dispatch delete directly in SweetAlert loader lifecycle
          await dispatch(deleteCategory(cat.id)).unwrap();
          return true;
        } catch (err) {
          Swal.showValidationMessage(`Request failed: ${err}`);
        }
      },
      allowOutsideClick: () => !Swal.isLoading()
    });
  };

  const parentOptions = categories
    .filter((c) => !editing || c.id !== editing.id)
    .map((c) => ({ value: c.id, label: c.name }));

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">Categories</h1>
          <p className="text-sm text-ink-soft">Organize the catalog into browsable groups.</p>
        </div>
        <button 
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 transition"
        >
          New category
        </button>
      </header>

      <div className="overflow-hidden rounded border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-ink-soft">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Parent</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {loading && categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-ink-soft">
                  Loading categories…
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-ink-soft">
                  No categories yet. Create the first one to start organizing products.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="border-b border-line last:border-0 hover:bg-paper/40">
                  <td className="px-4 py-3 font-medium text-ink">{cat.name}</td>
                  <td className="px-4 py-3 font-mono-data text-ink-soft">{cat.slug}</td>
                  <td className="px-4 py-3 text-ink-soft">
                    {categories.find((c) => c.id === cat.parent_id)?.name || "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => openEdit(cat)}
                        className="px-2.5 py-1.5 border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 transition"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(cat)}
                        className="px-2.5 py-1.5 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700 transition"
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

      {/* Manual Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full overflow-hidden mx-4">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-md font-semibold text-gray-900">
                {editing ? "Edit category" : "New category"}
              </h2>
            </div>
            
            <form onSubmit={submit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`w-full px-3 py-2 border rounded text-sm focus:outline-none focus:ring-1 ${
                    errors.name ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                  }`}
                />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className={`w-full px-3 py-2 border rounded text-sm focus:outline-none focus:ring-1 ${
                    errors.slug ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                  }`}
                />
                <p className="text-[11px] text-gray-400 mt-1">Used in category URLs, must be unique.</p>
                {errors.slug && <p className="text-xs text-red-500 mt-1">{errors.slug}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Parent category</label>
                <select
                  value={form.parent_id}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">No parent (top level)</option>
                  {parentOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded text-sm font-medium hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:bg-blue-400 transition"
                >
                  {saving ? "Saving…" : "Save category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}