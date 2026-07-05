const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  fetchWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controllers/wishlist-controller");
const fetchUser = require("../middlewares/fetchUser");

router.get("/", fetchUser, fetchWishlist);
router.post("/:productId", fetchUser, addToWishlist);
router.delete("/:productId", fetchUser, removeFromWishlist);

module.exports = router;