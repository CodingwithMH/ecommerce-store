import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchOrderById, updateOrderStatus, clearCurrentOrder } from "../store/orders/orderSlice"; // Adjust relative path to matching directory index
import Swal from "sweetalert2";

const money = (n) => `$${Number(n).toFixed(2)}`;

function AddressBlock({ title, address }) {
  if (!address) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-gray-400">{title}</p>
      <p className="text-sm text-gray-900">
        {address.line1}
        {address.line2 ? `, ${address.line2}` : ""}
        <br />
        {address.city}, {address.state} {address.postal_code}
        <br />
        {address.country}
      </p>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();

  // Consume UI variables directly from slice global state fields
  const { currentOrder: order, currentOrderItems: items, loading } = useSelector((state) => state.orders);

  const [nextStatus, setNextStatus] = useState("");
  const [updating, setUpdating] = useState(false);

  // Load and unwrap order attributes to sync initial selection status tracking
  useEffect(() => {
    dispatch(fetchOrderById(id))
      .unwrap()
      .then((data) => {
        if (data?.order) setNextStatus(data.order.status);
      });

    // Clean up current state footprint when unmounting the visual element
    return () => {
      dispatch(clearCurrentOrder());
    };
  }, [dispatch, id]);

  // Sync internal state tracking fallback if order value mutates independently 
  useEffect(() => {
    if (order) {
      setNextStatus(order.status);
    }
  }, [order]);

  const handleUpdateStatusClick = async () => {
    if (nextStatus === order.status) return;

    // Trigger explicit modal verification before updating inventory metrics
    if (nextStatus === "shipped") {
      Swal.fire({
        title: "Mark order as Shipped?",
        text: "This action decrements stock for every line item. If any variant is short on stock, the update will fail.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3b82f6", // Blue 500
        cancelButtonColor: "#6b7280",  // Gray 500
        confirmButtonText: "Confirm Shipment",
        showLoaderOnConfirm: true,
        preConfirm: async () => {
          try {
            await dispatch(updateOrderStatus({ id, status: nextStatus })).unwrap();
            return true;
          } catch (err) {
            Swal.showValidationMessage(`Request failed: ${err}`);
          }
        },
        allowOutsideClick: () => !Swal.isLoading()
      });
      return;
    }

    // Default transactional state processing path
    setUpdating(true);
    try {
      await dispatch(updateOrderStatus({ id, status: nextStatus })).unwrap();
    } catch {
      // Revert select interaction control elements back on failure bounds
      setNextStatus(order.status);
    } finally {
      setUpdating(false);
    }
  };

  if (loading && !order) return <p className="text-sm text-gray-400">Loading order…</p>;
  if (!order) return <p className="text-sm text-red-600">Order not found.</p>;

  let shipping, billing;
  try {
    shipping = typeof order.shipping_address === "string" ? JSON.parse(order.shipping_address) : order.shipping_address;
    billing = typeof order.billing_address === "string" ? JSON.parse(order.billing_address) : order.billing_address;
  } catch {
    shipping = order.shipping_address;
    billing = order.billing_address;
  }

  return (
    <div className="max-w-3xl">
      <Link to="/orders" className="mb-4 inline-block text-xs text-gray-400 hover:text-blue-600 transition">
        ← Back to orders
      </Link>

      <header className="mb-6 flex items-start justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <h1 className="font-mono text-lg font-semibold text-gray-900">
              {order.guest_order_id || `#${String(order.id).slice(0, 8)}`}
            </h1>
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800 capitalize">
              {order.status}
            </span>
          </div>
          <p className="text-sm text-gray-400">
            Placed {new Date(order.placed_at).toLocaleString()} ·{" "}
            {order.user_id ? "Registered customer" : "Guest checkout"} · Paid via{" "}
            {order.payment_method}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <select
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
            className="w-40 px-3 py-1.5 border border-gray-300 rounded text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {["placed","processing","packed","shipped","delivered","cancelled"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          
          <button
            onClick={handleUpdateStatusClick}
            disabled={updating || loading || nextStatus === order.status}
            className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:text-gray-500 transition shadow-sm"
          >
            {updating ? "Updating…" : "Update status"}
          </button>
        </div>
      </header>

      {nextStatus === "shipped" && order.status !== "shipped" && (
        <div className="mb-6 rounded border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Marking as shipped decrements stock for every line item. If any variant is short on
          stock, the update will be rejected.
        </div>
      )}

      <section className="mb-8 grid grid-cols-2 gap-6 rounded border border-gray-200 bg-white px-5 py-4 shadow-sm">
        <AddressBlock title="Shipping address" address={shipping} />
        <AddressBlock title="Billing address" address={billing} />
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Items</h2>
        <div className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/70 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-2.5 font-medium">SKU</th>
                <th className="px-4 py-2.5 font-medium">Details</th>
                <th className="px-4 py-2.5 font-medium">Qty</th>
                <th className="px-4 py-2.5 font-medium">Price</th>
                <th className="px-4 py-2.5 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-2.5 font-mono text-gray-900">{it.sku}</td>
                  <td className="px-4 py-2.5 text-gray-500">
                    {[it.size, it.color, it.material].filter(Boolean).join(" / ") || "—"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-gray-900">{it.quantity}</td>
                  <td className="px-4 py-2.5 font-mono text-gray-500">{money(it.price)}</td>
                  <td className="px-4 py-2.5 font-mono text-gray-900">{money(it.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ml-auto w-64 space-y-1.5 rounded border border-gray-200 bg-white px-4 py-4 text-sm shadow-sm">
        <div className="flex justify-between text-gray-500">
          <span>Subtotal</span>
          <span className="font-mono">{money(order.subtotal)}</span>
        </div>
        {Number(order.discount_amount) > 0 && (
          <div className="flex justify-between text-blue-600">
            <span>Discount</span>
            <span className="font-mono">-{money(order.discount_amount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-gray-200 pt-1.5 font-medium text-gray-900">
          <span>Total</span>
          <span className="font-mono">{money(order.total)}</span>
        </div>
      </section>

      {order.notes && (
        <section className="mt-6">
          <p className="mb-1 text-xs font-medium text-gray-400">Customer notes</p>
          <p className="text-sm text-gray-900 bg-gray-50 border border-gray-200 rounded p-3">{order.notes}</p>
        </section>
      )}
    </div>
  );
}