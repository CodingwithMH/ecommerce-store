const { con } = require("../utils/db");

// GET /api/reviews/product/:productId  (public - approved only)
const fetchProductReviews = async (req, res) => {
  try {
    const result = await con.query(
      `SELECT r.*, u.first_name, u.last_name,
              COALESCE(json_agg(ri.url) FILTER (WHERE ri.id IS NOT NULL), '[]') AS images
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN review_images ri ON ri.review_id = r.id
       WHERE r.product_id = $1 AND r.approved = TRUE
       GROUP BY r.id, u.first_name, u.last_name
       ORDER BY r.created_at DESC`,
      [req.params.productId]
    );
    return res.json({ reviews: result.rows });
  } catch (err) {
    console.error("fetchProductReviews error:", err);
    return res.status(500).json({ error: "Failed to fetch reviews" });
  }
};

// POST /api/reviews  (user) - body: { order_item_id, rating, description, images: [url,...] }
const createReview = async (req, res) => {
  const { order_item_id, rating, description, images } = req.body;

  if (!order_item_id || !rating) {
    return res.status(400).json({ error: "order_item_id and rating are required" });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: "rating must be between 1 and 5" });
  }

  try {
    await con.query("BEGIN");

    // Verify this order_item belongs to the user and the order was delivered
    const ownershipResult = await con.query(
      `SELECT oi.id, oi.variant_id, o.status, o.user_id, pv.product_id
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN product_variants pv ON pv.id = oi.variant_id
       WHERE oi.id = $1`,
      [order_item_id]
    );

    if (ownershipResult.rows.length === 0) {
      await con.query("ROLLBACK");
      return res.status(404).json({ error: "Order item not found" });
    }
    const item = ownershipResult.rows[0];

    if (item.user_id !== req.userId) {
      await con.query("ROLLBACK");
      return res.status(403).json({ error: "You did not purchase this item" });
    }
    if (item.status !== "delivered") {
      await con.query("ROLLBACK");
      return res.status(400).json({ error: "You can only review items after delivery" });
    }

    const reviewResult = await con.query(
      `INSERT INTO reviews (product_id, user_id, order_item_id, rating, description)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
      [item.product_id, req.userId, order_item_id, rating, description || null]
    );
    const review = reviewResult.rows[0];

    if (Array.isArray(images) && images.length > 0) {
      for (const url of images) {
        await con.query(
          `INSERT INTO review_images (review_id, url) VALUES ($1,$2)`,
          [review.id, url]
        );
      }
    }

    await con.query("COMMIT");
    return res.status(201).json({ review });
  } catch (err) {
    await con.query("ROLLBACK");
    if (err.code === "23505") {
      // unique_violation on (user_id, order_item_id)
      return res.status(409).json({ error: "You already reviewed this item" });
    }
    console.error("createReview error:", err);
    return res.status(500).json({ error: "Failed to create review" });
  }
};

// PUT /api/reviews/:id  (owner only) - resets approval, requires re-approval
const updateReview = async (req, res) => {
  const { rating, description } = req.body;
  if (rating !== undefined && (rating < 1 || rating > 5)) {
    return res.status(400).json({ error: "rating must be between 1 and 5" });
  }
  try {
    const result = await con.query(
      `UPDATE reviews
       SET rating = COALESCE($1, rating),
           description = COALESCE($2, description),
           approved = FALSE,
           approved_at = NULL
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
      [rating ?? null, description ?? null, req.params.id, req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Review not found or not yours" });
    }
    return res.json({ review: result.rows[0] });
  } catch (err) {
    console.error("updateReview error:", err);
    return res.status(500).json({ error: "Failed to update review" });
  }
};

// DELETE /api/reviews/:id  (owner only)
const deleteReview = async (req, res) => {
  try {
    const result = await con.query(
      `DELETE FROM reviews WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Review not found or not yours" });
    }
    return res.json({ message: "Review deleted" });
  } catch (err) {
    console.error("deleteReview error:", err);
    return res.status(500).json({ error: "Failed to delete review" });
  }
};

// GET /api/reviews  (admin) - all reviews including unapproved
const fetchAllReviewsAdmin = async (req, res) => {
  try {
    const { approved } = req.query;
    const params = [];
    let where = "";
    if (approved !== undefined) {
      params.push(approved === "true");
      where = `WHERE r.approved = $1`;
    }
    const result = await con.query(
      `SELECT r.*, u.first_name, u.last_name, p.title AS product_title
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN products p ON p.id = r.product_id
       ${where}
       ORDER BY r.created_at DESC`,
      params
    );
    return res.json({ reviews: result.rows });
  } catch (err) {
    console.error("fetchAllReviewsAdmin error:", err);
    return res.status(500).json({ error: "Failed to fetch reviews" });
  }
};

// PUT /api/reviews/:id/approve  (admin)
const approveReview = async (req, res) => {
  try {
    const result = await con.query(
      `UPDATE reviews SET approved = TRUE, approved_at = NOW() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Review not found" });
    }
    return res.json({ review: result.rows[0] });
  } catch (err) {
    console.error("approveReview error:", err);
    return res.status(500).json({ error: "Failed to approve review" });
  }
};

module.exports = {
  fetchProductReviews,
  createReview,
  updateReview,
  deleteReview,
  fetchAllReviewsAdmin,
  approveReview,
};