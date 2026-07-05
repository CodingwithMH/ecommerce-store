const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  fetchVendors,
  fetchVendorById,
  updateVendor,
  deleteVendor,
  createVendor,
} = require("../controllers/vendors-controller");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");

router.get("/", fetchUser, checkAdmin, fetchVendors);
router.get("/:id", fetchUser, checkAdmin, fetchVendorById);
router.post("/", fetchUser, checkAdmin, createVendor);
router.put("/:id", fetchUser, checkAdmin, updateVendor);
router.delete("/:id", fetchUser, checkAdmin, deleteVendor);

module.exports = router;
