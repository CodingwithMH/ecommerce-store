const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  placeOrder,
  fetchMyOrders,
  fetchOrderById,
  fetchGuestOrder,
  fetchAllOrders,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/orders-controller");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");
const optionalAuth = require("../middlewares/optionalAuth");

router.post("/", optionalAuth, placeOrder);
router.get("/my-orders", fetchUser, fetchMyOrders);
router.get("/guest/:guestOrderId", fetchGuestOrder);
router.get("/", fetchUser, checkAdmin, fetchAllOrders);
router.get("/:id", optionalAuth, fetchOrderById);
router.put("/:id/status", fetchUser, checkAdmin, updateOrderStatus);
router.put("/:id/cancel", fetchUser, cancelOrder);

module.exports = router;