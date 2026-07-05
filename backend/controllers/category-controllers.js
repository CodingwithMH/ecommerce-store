const { con } = require("../utils/db");

const fetchCategories = async (req, res) => {
  try {
    const result = await con.query(
      "SELECT * FROM categories ORDER BY name ASC;"
    );
    res.json({ categories: result.rows });
  } catch (err) {
    console.error("fetchCategories:", err);
    res.status(500).json({ message: "Failed to fetch categories." });
  }
}

const fetchCategoryById = async (req, res) => {
  try {
    const result = await con.query(
      "SELECT * FROM categories WHERE id = $1;",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Category not found." });
    res.json({ category: result.rows[0] });
  } catch (err) {
    console.error("fetchCategory:", err);
    res.status(500).json({ message: "Failed to fetch category." });
  }
}

const createCategory = async (req, res) => {
  try {
    const { name, slug, parent_id } = req.body;
    if (!name || !slug) return res.status(400).json({ message: "Name and slug are required." });

    const result = await con.query(
      `INSERT INTO categories (name, slug, parent_id)
       VALUES ($1, $2, $3) RETURNING *;`,
      [name, slug, parent_id || null]
    );
    res.status(201).json({ message: "Category created.", category: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ message: "Slug already exists." });
    console.error("createCategory:", err);
    res.status(500).json({ message: "Failed to create category." });
  }
}

const updateCategory = async (req, res) => {
  try {
    const { name, slug, parent_id } = req.body;
    const result = await con.query(
      `UPDATE categories
       SET name      = COALESCE($1, name),
           slug      = COALESCE($2, slug),
           parent_id = COALESCE($3, parent_id),
           updated_at = NOW()
       WHERE id = $4 RETURNING *;`,
      [name, slug, parent_id, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Category not found." });
    res.json({ message: "Category updated.", category: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ message: "Slug already exists." });
    console.error("updateCategory:", err);
    res.status(500).json({ message: "Failed to update category." });
  }
}

const deleteCategory = async (req, res) => {
  try {
    const result = await con.query(
      "DELETE FROM categories WHERE id = $1 RETURNING id;",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Category not found." });
    res.json({ message: "Category deleted." });
  } catch (err) {
    console.error("deleteCategory:", err);
    res.status(500).json({ message: "Failed to delete category." });
  }
}

module.exports = {
    fetchCategories,
    fetchCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
}