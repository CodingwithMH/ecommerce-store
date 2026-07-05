const { con } = require("../utils/db");

/**
 * Fetch all addresses for the authenticated user
 */
const fetchMyAddresses = async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await con.query(
      `SELECT * FROM addresses WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return res.status(200).json({ success: true, addresses: result.rows });
  } catch (error) {
    console.error("Error fetching addresses:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Fetch a single address by its ID (ensuring it belongs to the user)
 */
const fetchAddressById = async (req, res) => {
  const userId = req.user.id;
  const addressId = req.params.id;

  try {
    const result = await con.query(
      `SELECT * FROM addresses WHERE id = $1 AND user_id = $2`,
      [addressId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    return res.status(200).json({ success: true, address: result.rows[0] });
  } catch (error) {
    console.error("Error fetching address:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Create a new address for the authenticated user
 */
const createAddress = async (req, res) => {
  const userId = req.user.id;
  const {
    label,
    line1,
    line2,
    city,
    state,
    postal_code,
    country,
    phone,
    is_default_shipping,
    is_default_billing,
  } = req.body;

  if (!line1 || !city || !country) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    // Start transaction to handle toggling old defaults if new defaults are true
    await con.query("BEGIN");

    if (is_default_shipping === true) {
      await con.query(
        `UPDATE addresses SET is_default_shipping = FALSE WHERE user_id = $1`,
        [userId]
      );
    }
    if (is_default_billing === true) {
      await con.query(
        `UPDATE addresses SET is_default_billing = FALSE WHERE user_id = $1`,
        [userId]
      );
    }

    const insertQuery = `
      INSERT INTO addresses (
        user_id, label, line1, line2, city, state, postal_code, country, phone, is_default_shipping, is_default_billing
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *;
    `;

    const result = await con.query(insertQuery, [
      userId,
      label || null,
      line1,
      line2 || null,
      city,
      state || null,
      postal_code || null,
      country,
      phone || null,
      is_default_shipping || false,
      is_default_billing || false,
    ]);

    await con.query("COMMIT");
    return res.status(201).json({ success: true, address: result.rows[0] });
  } catch (error) {
    await con.query("ROLLBACK");
    console.error("Error creating address:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Update an existing address
 */
const updateAddress = async (req, res) => {
  const userId = req.user.id;
  const addressId = req.params.id;
  const { label, line1, line2, city, state, postal_code, country, phone } = req.body;

  if (!line1 || !city || !country) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    const updateQuery = `
      UPDATE addresses 
      SET label = $1, line1 = $2, line2 = $3, city = $4, state = $5, postal_code = $6, country = $7, phone = $8, updated_at = NOW()
      WHERE id = $9 AND user_id = $10
      RETURNING *;
    `;

    const result = await con.query(updateQuery, [
      label || null,
      line1,
      line2 || null,
      city,
      state || null,
      postal_code || null,
      country,
      phone || null,
      addressId,
      userId,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Address not found or unauthorized" });
    }

    return res.status(200).json({ success: true, address: result.rows[0] });
  } catch (error) {
    console.error("Error updating address:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Delete an address
 */
const deleteAddress = async (req, res) => {
  const userId = req.user.id;
  const addressId = req.params.id;

  try {
    const result = await con.query(
      `DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING *`,
      [addressId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Address not found or unauthorized" });
    }

    return res.status(200).json({ success: true, message: "Address deleted successfully" });
  } catch (error) {
    console.error("Error deleting address:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Set an address as the default shipping or billing address
 * Expects body: { type: "shipping" | "billing" }
 */
const setDefaultAddress = async (req, res) => {
  const userId = req.user.id;
  const addressId = req.params.id;
  const { type } = req.body;

  if (!type || (type !== "shipping" && type !== "billing")) {
    return res.status(400).json({ success: false, message: "Invalid type. Must be 'shipping' or 'billing'." });
  }

  const fieldToSet = type === "shipping" ? "is_default_shipping" : "is_default_billing";

  try {
    await con.query("BEGIN");

    // First check if the address exists and belongs to the user
    const checkAddress = await con.query(
      `SELECT id FROM addresses WHERE id = $1 AND user_id = $2`,
      [addressId, userId]
    );

    if (checkAddress.rows.length === 0) {
      await con.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "Address not found or unauthorized" });
    }

    // Reset all other addresses of this user to false for this specific type
    await con.query(
      `UPDATE addresses SET ${fieldToSet} = FALSE WHERE user_id = $1`,
      [userId]
    );

    // Set the chosen address to true
    const result = await con.query(
      `UPDATE addresses SET ${fieldToSet} = TRUE, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [addressId]
    );

    await con.query("COMMIT");
    return res.status(200).json({ success: true, address: result.rows[0] });
  } catch (error) {
    await con.query("ROLLBACK");
    console.error("Error setting default address:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  fetchMyAddresses,
  fetchAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};