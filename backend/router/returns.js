const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  requestReturn,
  fetchMyReturns,
  fetchAllReturnsAdmin,
  updateReturnStatus,
} = require("../controllers/returns-controller");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");

// Logged-in user: request a return for a delivered order_item
router.post("/", fetchUser, requestReturn);

// Logged-in user: view their own return requests
router.get("/my-returns", fetchUser, fetchMyReturns);

// Admin: view all return requests
router.get("/", fetchUser, checkAdmin, fetchAllReturnsAdmin);

// Admin: approve/reject/complete a return
router.put("/:id/status", fetchUser, checkAdmin, updateReturnStatus);

module.exports = router;