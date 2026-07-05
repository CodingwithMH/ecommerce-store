const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  fetchAllCoupons,
  fetchCouponByCode,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} = require("../controllers/coupons-controller");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");

// Admin only
router.get("/", fetchUser, checkAdmin, fetchAllCoupons);
router.get("/:code", fetchUser, checkAdmin, fetchCouponByCode);
router.post("/", fetchUser, checkAdmin, createCoupon);
router.put("/:id", fetchUser, checkAdmin, updateCoupon);
router.delete("/:id", fetchUser, checkAdmin, deleteCoupon);

module.exports = router;