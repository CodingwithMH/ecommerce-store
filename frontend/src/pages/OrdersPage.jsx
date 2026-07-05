import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllOrders } from "../store/orders/orderSlice";

const money = (n) => `$${Number(n).toFixed(2)}`;

export default function OrdersPage() {
  const dispatch = useDispatch();
  
  // Consume data array and fetching metrics directly from Redux global state
  const { ordersList: orders, loading } = useSelector((state) => state.orders);
  const [status, setStatus] = useState("");

  // Re-trigger global query whenever the local status filter changes
  useEffect(() => {
    dispatch(fetchAllOrders({ status: status || undefined }));
  }, [dispatch, status]);

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500">Track fulfillment from placed to delivered.</p>
        </div>
        
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-48 px-3 py-1.5 border border-gray-300 rounded text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">All statuses</option>
          {["placed","processing","packed","shipped","delivered","cancelled"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </header>

      <div className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/70 text-xs uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Placed</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Loading orders…
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No orders {status ? `with status "${status}"` : "yet"}.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/40">
                  <td className="px-4 py-3">
                    <Link to={`/orders/${o.id}`} className="font-mono text-blue-600 hover:text-blue-800 font-medium">
                      {o.guest_order_id || `#${String(o.id).slice(0, 8)}`}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {o.user_id ? "Registered customer" : "Guest"}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(o.placed_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-900">{money(o.total)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize border ${
                      o.status === 'delivered' ? 'bg-green-50 text-green-700 border-green-200' :
                      o.status === 'shipped' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      o.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 
                      'bg-yellow-50 text-yellow-700 border-yellow-200'
                    }`}>
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}