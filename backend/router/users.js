const express = require("express");
const {
  registerUser,
  fetchAllUsers,
  deleteUser,
  loginUser,
  updateUser,
  forgotPassword,
  resetPassword,
  verifyEmail,
  checkAuth,
} = require("../controllers/users-controller");
const { body } = require("express-validator");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");
let router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/fetch-users",fetchUser, checkAdmin, fetchAllUsers);
router.delete("/delete/:id", fetchUser , deleteUser);
router.put("/update/:id", fetchUser, updateUser);
router.post("/forgot-password", forgotPassword);
router.get("/verify-email", verifyEmail);
router.get("/check-auth", fetchUser, checkAuth);

router.put(
  "/reset-password/:token",
  [
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  resetPassword,
);

module.exports = router;
