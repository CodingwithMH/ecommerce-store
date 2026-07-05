const { con } = require("../utils/db");

const fetchAllCoupons = async (req, res) => {
  try {
    const result = await con.query(
      `SELECT * FROM coupons ORDER BY created_at DESC`
    );
    return res.status(200).json({ success: true, coupons: result.rows });
  } catch (error) {
    console.error("Error fetching coupons:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const fetchCouponByCode = async (req, res) => {
  const { code } = req.params;

  try {
    const result = await con.query(
      `SELECT * FROM coupons WHERE UPPER(code) = UPPER($1)`,
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    return res.status(200).json({ success: true, coupon: result.rows[0] });
  } catch (error) {
    console.error("Error fetching coupon by code:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const createCoupon = async (req, res) => {
  const {
    code,
    description,
    discount_type,
    value,
    min_order_total,
    usage_limit,
    expires_at,
    is_active,
  } = req.body;

  // Basic validation based on schema constraints
  if (!code || !discount_type || value === undefined) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  if (discount_type !== "flat" && discount_type !== "percentage") {
    return res.status(400).json({ success: false, message: "Discount type must be 'flat' or 'percentage'" });
  }

  if (Number(value) <= 0) {
    return res.status(400).json({ success: false, message: "Coupon value must be greater than 0" });
  }

  try {
    const insertQuery = `
      INSERT INTO coupons (
        code, description, discount_type, value, min_order_total, usage_limit, expires_at, is_active
      ) VALUES (UPPER($1), $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `;

    const result = await con.query(insertQuery, [
      code.trim(),
      description || null,
      discount_type,
      value,
      min_order_total || 0,
      usage_limit || null, // NULL represents unlimited usage
      expires_at || null,
      is_active !== undefined ? is_active : true,
    ]);

    return res.status(201).json({ success: true, coupon: result.rows[0] });
  } catch (error) {
    // Unique constraint violation check for duplicate codes
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "A coupon with this code already exists" });
    }
    console.error("Error creating coupon:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateCoupon = async (req, res) => {
  const { id } = req.params;
  const {
    code,
    description,
    discount_type,
    value,
    min_order_total,
    usage_limit,
    expires_at,
    is_active,
  } = req.body;

  if (!code || !discount_type || value === undefined) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    const updateQuery = `
      UPDATE coupons
      SET code = UPPER($1), description = $2, discount_type = $3, value = $4, 
          min_order_total = $5, usage_limit = $6, expires_at = $7, is_active = $8, updated_at = NOW()
      WHERE id = $9
      RETURNING *;
    `;

    const result = await con.query(updateQuery, [
      code.trim(),
      description || null,
      discount_type,
      value,
      min_order_total || 0,
      usage_limit || null,
      expires_at || null,
      is_active !== undefined ? is_active : true,
      id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    return res.status(200).json({ success: true, coupon: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "A coupon with this code already exists" });
    }
    console.error("Error updating coupon:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deleteCoupon = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await con.query(
      `DELETE FROM coupons WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    return res.status(200).json({ success: true, message: "Coupon deleted successfully" });
  } catch (error) {
    console.error("Error deleting coupon:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  fetchAllCoupons,
  fetchCouponByCode,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};