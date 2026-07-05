const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  fetchMyAddresses,
  fetchAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} = require("../controllers/addresses-controller");
const fetchUser = require("../middlewares/fetchUser");

router.get("/", fetchUser, fetchMyAddresses);
router.get("/:id", fetchUser, fetchAddressById);
router.post("/", fetchUser, createAddress);
router.put("/:id", fetchUser, updateAddress);
router.delete("/:id", fetchUser, deleteAddress);

// e.g. body: { type: "shipping" | "billing" }
router.put("/:id/default", fetchUser, setDefaultAddress);

module.exports = router;