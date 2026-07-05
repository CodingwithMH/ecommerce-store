const { con } = require("../utils/db");

const fetchVendors = async (req, res) => {
  try {
    const result = await con.query(
      "SELECT id, name, email, phone, status, created_at FROM vendors ORDER BY created_at DESC;"
    );
    res.json({ vendors: result.rows });
  } catch (err) {
    console.error("fetchVendors:", err);
    res.status(500).json({ message: "Failed to fetch vendors." });
  }
}

const fetchVendorById = async (req, res) => {
  try {
    const result = await con.query(
      "SELECT id, name, email, phone, status FROM vendors WHERE id = $1;",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Vendor not found." });
    res.json({ vendor: result.rows[0] });
  } catch (err) {
    console.error("fetchVendor:", err);
    res.status(500).json({ message: "Failed to fetch vendor." });
  }
}

const createVendor = async (req, res) => {
  try {
    const { name, email, phone, status } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name and email are required." });

    const result = await con.query(
      `INSERT INTO vendors (name, email, phone, status)
       VALUES ($1, $2, $3, $4) RETURNING *;`,
      [name, email, phone || null, status || "active"]
    );
    res.status(201).json({ message: "Vendor created.", vendor: result.rows[0] });
  } catch (err) {
    console.error("createVendor:", err);
    res.status(500).json({ message: "Failed to create vendor." });
  }
}

const updateVendor = async (req, res) => {
  try {
    const { name, email, phone, status } = req.body;
    const result = await con.query(
      `UPDATE vendors
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           status = COALESCE($4, status),
           updated_at = NOW()
       WHERE id = $5 RETURNING *;`,
      [name, email, phone, status, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Vendor not found." });
    res.json({ message: "Vendor updated.", vendor: result.rows[0] });
  } catch (err) {
    console.error("updateVendor:", err);
    res.status(500).json({ message: "Failed to update vendor." });
  }
}

const deleteVendor = async (req, res) => {
  try {
    const result = await con.query(
      "DELETE FROM vendors WHERE id = $1 RETURNING id;",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Vendor not found." });
    res.json({ message: "Vendor deleted." });
  } catch (err) {
    console.error("deleteVendor:", err);
    res.status(500).json({ message: "Failed to delete vendor." });
  }
}

module.exports = {
    fetchVendors,
    fetchVendorById,
    createVendor,
    updateVendor,
    deleteVendor
}