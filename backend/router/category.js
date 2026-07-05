const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");
const { fetchCategories, fetchCategoryById, createCategory, updateCategory, deleteCategory } = require("../controllers/category-controllers");

router.get("/", fetchCategories);
router.get("/:id", fetchCategoryById);

// Admin only
router.post("/", fetchUser, checkAdmin, createCategory);
router.put("/:id", fetchUser, checkAdmin, updateCategory);
router.delete("/:id", fetchUser, checkAdmin, deleteCategory);

module.exports = router;