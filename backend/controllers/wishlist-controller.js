const { con } = require("../utils/db");

const fetchWishlist = async (req, res) => {
  const userId = req.user.id;

  try {
    const query = `
      SELECT 
        w.id AS wishlist_item_id,
        w.added_at,
        p.id AS product_id,
        p.title,
        p.slug,
        p.base_price,
        p.is_active,
        (
          SELECT pi.url 
          FROM product_images pi 
          WHERE pi.product_id = p.id AND pi.is_primary = TRUE 
          LIMIT 1
        ) AS primary_image_url
      FROM wishlists w
      INNER JOIN products p ON w.product_id = p.id
      WHERE w.user_id = $1
      ORDER BY w.added_at DESC;
    `;

    const result = await con.query(query, [userId]);
    return res.status(200).json({ success: true, wishlist: result.rows });
  } catch (error) {
    console.error("Error fetching wishlist:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};


const addToWishlist = async (req, res) => {
  const userId = req.user.id;
  const { productId } = req.params;

  try {
    // 1. Verify if the product actually exists before wishlisting it
    const productCheck = await con.query(
      `SELECT id FROM products WHERE id = $1`,
      [productId]
    );

    if (productCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    // 2. Insert into wishlist
    const insertQuery = `
      INSERT INTO wishlists (user_id, product_id)
      VALUES ($1, $2)
      RETURNING *;
    `;

    const result = await con.query(insertQuery, [userId, productId]);
    return res.status(201).json({ 
      success: true, 
      message: "Product added to wishlist successfully", 
      wishlist: result.rows[0] 
    });
  } catch (error) {
    // Unique constraint violation check (user_id, product_id combination must be unique)
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "Product is already in your wishlist" });
    }
    console.error("Error adding to wishlist:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};


const removeFromWishlist = async (req, res) => {
  const userId = req.user.id;
  const { productId } = req.params;

  try {
    const result = await con.query(
      `DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2 RETURNING *`,
      [userId, productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Item not found in your wishlist" });
    }

    return res.status(200).json({ success: true, message: "Product removed from wishlist successfully" });
  } catch (error) {
    console.error("Error removing from wishlist:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  fetchWishlist,
  addToWishlist,
  removeFromWishlist,
};