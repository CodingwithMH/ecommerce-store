const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const { v4: uuidv4 } = require("uuid");
const { fetchCart, addCartItem, updateCartItem, removeCartItem, clearCart, removeCoupon, applyCoupon, syncCart } = require("../controllers/cart-controller");
const optionalAuth = require("../middlewares/optionalAuth");


router.get("/", optionalAuth, fetchCart);
router.post("/items", optionalAuth, addCartItem);
router.put("/items/:itemId", optionalAuth, updateCartItem);
router.delete("/items/:itemId", optionalAuth, removeCartItem);
router.delete("/", optionalAuth, clearCart);

router.post("/coupon", optionalAuth, applyCoupon );
router.delete("/coupon", optionalAuth, removeCoupon);

router.post("/sync", optionalAuth, syncCart);

module.exports = router;