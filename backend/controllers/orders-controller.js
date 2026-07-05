const { con } = require("../utils/db");
const { v4: uuidv4 } = require("uuid");


const placeOrder = async (req, res) => {
  const { payment_method, shipping_address, billing_address, notes } = req.body;

  if (!payment_method || !["cod", "bank_transfer", "card"].includes(payment_method)) {
    return res.status(400).json({ error: "Valid payment_method is required (cod, bank_transfer, card)" });
  }
  if (!shipping_address || !billing_address) {
    return res.status(400).json({ error: "shipping_address and billing_address are required" });
  }
  try {

    const cart = await getCartForRequest(req);
    if (!cart) {
      return res.status(400).json({ error: "No cart found for this session/user" });
    }

    const itemsResult = await con.query(
      `SELECT ci.variant_id, ci.quantity, pv.price, pv.stock, pv.is_active
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       WHERE ci.cart_id = $1`,
      [cart.id]
    );

    if (itemsResult.rows.length === 0) {
      return res.status(400).json({ error: "Cart is empty" });
    }

    // Verify availability (informational at order time; real decrement happens on ship)
    for (const item of itemsResult.rows) {
      if (!item.is_active) {
        return res.status(400).json({ error: `A product in your cart is no longer available` });
      }
    }

    const subtotal = itemsResult.rows.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );

    // Apply coupon if attached to cart
    let discountAmount = 0;
    let couponId = null;
    if (cart.coupon_id) {
      const couponResult = await con.query(
        `SELECT * FROM coupons WHERE id = $1 AND is_active = TRUE
         AND (expires_at IS NULL OR expires_at > NOW())
         AND (usage_limit IS NULL OR used_count < usage_limit)`,
        [cart.coupon_id]
      );
      const coupon = couponResult.rows[0];
      if (coupon && subtotal >= Number(coupon.min_order_total || 0)) {
        discountAmount =
          coupon.discount_type === "percentage"
            ? (subtotal * Number(coupon.value)) / 100
            : Number(coupon.value);
        discountAmount = Math.min(discountAmount, subtotal);
        couponId = coupon.id;
      }
    }

    const total = subtotal - discountAmount;
    const guestOrderId = req.user.id ? null : `GUEST-${uuidv4().split("-")[0].toUpperCase()}`;

    const orderResult = await con.query(
      `INSERT INTO orders
        (user_id, guest_order_id, payment_method, subtotal, discount_amount, total,
         shipping_address, billing_address, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        req.user.id || null,
        guestOrderId,
        payment_method,
        subtotal,
        discountAmount,
        total,
        JSON.stringify(shipping_address),
        JSON.stringify(billing_address),
        notes || null,
      ]
    );
    const order = orderResult.rows[0];

    for (const item of itemsResult.rows) {
      const lineTotal = Number(item.price) * item.quantity;
      await con.query(
        `INSERT INTO order_items (order_id, variant_id, quantity, price, total)
         VALUES ($1,$2,$3,$4,$5)`,
        [order.id, item.variant_id, item.quantity, item.price, lineTotal]
      );
    }

    if (couponId) {
      await con.query(
        `INSERT INTO coupon_usages (coupon_id, user_id, order_id) VALUES ($1,$2,$3)`,
        [couponId, req.user.id || null, order.id]
      );
      await con.query(
        `UPDATE coupons SET used_count = used_count + 1 WHERE id = $1`,
        [couponId]
      );
    }

    // Clear the cart
    await con.query(`DELETE FROM cart_items WHERE cart_id = $1`, [cart.id]);
    await con.query(`UPDATE carts SET coupon_id = NULL WHERE id = $1`, [cart.id]);

    return res.status(201).json({ order });
  } catch (err) {
    console.error("placeOrder error:", err);
    return res.status(500).json({ error: "Failed to place order" });
  }
};

const fetchMyOrders = async (req, res) => {
  try {
    const result = await con.query(
      `SELECT * FROM orders WHERE user_id = $1 ORDER BY placed_at DESC`,
      [req.user.id]
    );
    return res.json({ orders: result.rows });
  } catch (err) {
    console.error("fetchMyOrders error:", err);
    return res.status(500).json({ error: "Failed to fetch orders" });
  }
};

// GET /api/orders/guest/:guestOrderId
const fetchGuestOrder = async (req, res) => {
  try {
    const result = await con.query(
      `SELECT * FROM orders WHERE guest_order_id = $1`,
      [req.params.guestOrderId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }
    const itemsResult = await con.query(
      `SELECT oi.*, pv.sku, pv.size, pv.color
       FROM order_items oi
       JOIN product_variants pv ON pv.id = oi.variant_id
       WHERE oi.order_id = $1`,
      [result.rows[0].id]
    );
    return res.json({ order: result.rows[0], items: itemsResult.rows });
  } catch (err) {
    console.error("fetchGuestOrder error:", err);
    return res.status(500).json({ error: "Failed to fetch order" });
  }
};

// GET /api/orders  (admin)
const fetchAllOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = "";
    if (status) {
      params.push(status);
      where = `WHERE status = $1`;
    }
    const result = await con.query(
      `SELECT * FROM orders ${where} ORDER BY placed_at DESC`,
      params
    );
    return res.json({ orders: result.rows });
  } catch (err) {
    console.error("fetchAllOrders error:", err);
    return res.status(500).json({ error: "Failed to fetch orders" });
  }
};

// GET /api/orders/:id  (owner or admin — ownership enforced here since route uses optionalAuth)
const fetchOrderById = async (req, res) => {
  try {
    const result = await con.query(`SELECT * FROM orders WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }
    const order = result.rows[0];

    // Ownership check: must be the order's user, or an admin (req.isAdmin set by upstream middleware if present)
    const isOwner = req.user.id && order.user_id === req.user.id;
    if (!isOwner && !req.isAdmin) {
      return res.status(403).json({ error: "Not authorized to view this order" });
    }

    const itemsResult = await con.query(
      `SELECT oi.*, pv.sku, pv.size, pv.color, pv.material
       FROM order_items oi
       JOIN product_variants pv ON pv.id = oi.variant_id
       WHERE oi.order_id = $1`,
      [order.id]
    );
    return res.json({ order, items: itemsResult.rows });
  } catch (err) {
    console.error("fetchOrderById error:", err);
    return res.status(500).json({ error: "Failed to fetch order" });
  }
};

// PUT /api/orders/:id/status  (admin)
// Valid transitions enforced loosely; stock decrements only on transition -> 'shipped'.
const VALID_STATUSES = ["placed", "processing", "packed", "shipped", "delivered", "cancelled"];

const updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
  }

  try {

    const orderResult = await con.query(
      `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
      [req.params.id]
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }
    const order = orderResult.rows[0];

    if (status === "shipped" && order.status !== "shipped") {
      const itemsResult = await con.query(
        `SELECT variant_id, quantity FROM order_items WHERE order_id = $1`,
        [order.id]
      );
      for (const item of itemsResult.rows) {
        const stockResult = await con.query(
          `SELECT stock FROM product_variants WHERE id = $1 FOR UPDATE`,
          [item.variant_id]
        );
        const currentStock = stockResult.rows[0]?.stock ?? 0;
        if (currentStock < item.quantity) {
          return res.status(409).json({
            error: `Insufficient stock for variant ${item.variant_id} to fulfill shipment`,
          });
        }
        await con.query(
          `UPDATE product_variants SET stock = stock - $1 WHERE id = $2`,
          [item.quantity, item.variant_id]
        );
      }
    }

    const updateResult = await con.query(
      `UPDATE orders SET status = $1 WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    );

    return res.json({ order: updateResult.rows[0] });
  } catch (err) {
    console.error("updateOrderStatus error:", err);
    return res.status(500).json({ error: "Failed to update order status" });
  }
};

// PUT /api/orders/:id/cancel  (owner only, and only while status = 'placed')
const cancelOrder = async (req, res) => {
  try {
    const result = await con.query(
      `UPDATE orders SET status = 'cancelled'
       WHERE id = $1 AND user_id = $2 AND status = 'placed'
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({
        error: "Order cannot be cancelled (not found, not yours, or already processing)",
      });
    }
    return res.json({ order: result.rows[0] });
  } catch (err) {
    console.error("cancelOrder error:", err);
    return res.status(500).json({ error: "Failed to cancel order" });
  }
};

module.exports = {
  placeOrder,
  fetchMyOrders,
  fetchOrderById,
  fetchGuestOrder,
  fetchAllOrders,
  updateOrderStatus,
  cancelOrder,
};