const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  fetchProductReviews,
  createReview,
  updateReview,
  deleteReview,
  fetchAllReviewsAdmin,
  approveReview,
} = require("../controllers/reviews-controller");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");

// Public: approved reviews for a product
router.get("/product/:productId", fetchProductReviews);

// Logged-in user: create a review (must reference a purchased order_item)
router.post("/", fetchUser, createReview);

// Logged-in user: edit/delete their own review
router.put("/:id", fetchUser, updateReview);
router.delete("/:id", fetchUser, deleteReview);

// Admin: view all reviews (including unapproved) and approve
router.get("/", fetchUser, checkAdmin, fetchAllReviewsAdmin);
router.put("/:id/approve", fetchUser, checkAdmin, approveReview);

module.exports = router;