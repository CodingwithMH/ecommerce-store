const { con } = require("../utils/db");

// POST /api/returns  (user) - body: { order_item_id, reason }
const requestReturn = async (req, res) => {
  const { order_item_id, reason } = req.body;

  if (!order_item_id || !reason) {
    return res.status(400).json({ error: "order_item_id and reason are required" });
  }

  try {
    // Verify this order_item belongs to the user and the order was delivered
    const ownershipResult = await con.query(
      `SELECT oi.id, o.status, o.user_id
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.id = $1`,
      [order_item_id]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({ error: "Order item not found" });
    }
    const item = ownershipResult.rows[0];

    if (item.user_id !== req.userId) {
      return res.status(403).json({ error: "You did not purchase this item" });
    }
    if (item.status !== "delivered") {
      return res.status(400).json({ error: "You can only request a return after delivery" });
    }

    const result = await con.query(
      `INSERT INTO returns (order_item_id, user_id, reason)
       VALUES ($1,$2,$3)
       RETURNING *`,
      [order_item_id, req.userId, reason]
    );

    return res.status(201).json({ return: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") {
      // unique_violation on order_item_id
      return res.status(409).json({ error: "A return has already been requested for this item" });
    }
    console.error("requestReturn error:", err);
    return res.status(500).json({ error: "Failed to request return" });
  }
};

// GET /api/returns/my-returns  (user)
const fetchMyReturns = async (req, res) => {
  try {
    const result = await con.query(
      `SELECT r.*, oi.order_id, oi.variant_id, oi.quantity, oi.price
       FROM returns r
       JOIN order_items oi ON oi.id = r.order_item_id
       WHERE r.user_id = $1
       ORDER BY r.requested_at DESC`,
      [req.userId]
    );
    return res.json({ returns: result.rows });
  } catch (err) {
    console.error("fetchMyReturns error:", err);
    return res.status(500).json({ error: "Failed to fetch returns" });
  }
};

// GET /api/returns  (admin)
const fetchAllReturnsAdmin = async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = "";
    if (status) {
      params.push(status);
      where = `WHERE r.status = $1`;
    }
    const result = await con.query(
      `SELECT r.*, u.first_name, u.last_name, u.email,
              oi.order_id, oi.variant_id, oi.quantity, oi.price
       FROM returns r
       JOIN users u ON u.id = r.user_id
       JOIN order_items oi ON oi.id = r.order_item_id
       ${where}
       ORDER BY r.requested_at DESC`,
      params
    );
    return res.json({ returns: result.rows });
  } catch (err) {
    console.error("fetchAllReturnsAdmin error:", err);
    return res.status(500).json({ error: "Failed to fetch returns" });
  }
};

// PUT /api/returns/:id/status  (admin) - body: { status, admin_notes }
const VALID_RETURN_STATUSES = ["requested", "approved", "rejected", "completed"];

const updateReturnStatus = async (req, res) => {
  const { status, admin_notes } = req.body;
  if (!VALID_RETURN_STATUSES.includes(status)) {
    return res
      .status(400)
      .json({ error: `status must be one of: ${VALID_RETURN_STATUSES.join(", ")}` });
  }

  try {
    const result = await con.query(
      `UPDATE returns
       SET status = $1, admin_notes = COALESCE($2, admin_notes)
       WHERE id = $3
       RETURNING *`,
      [status, admin_notes ?? null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Return request not found" });
    }
    return res.json({ return: result.rows[0] });
  } catch (err) {
    console.error("updateReturnStatus error:", err);
    return res.status(500).json({ error: "Failed to update return status" });
  }
};

module.exports = {
  requestReturn,
  fetchMyReturns,
  fetchAllReturnsAdmin,
  updateReturnStatus,
};