const express = require("express");
const router = express.Router();
const { con } = require("../utils/db");
const {
  fetchAllProducts,
    fetchProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    fetchProductVariants,
    createVariant,
    updateVariant,
    deleteVariant,
    fetchProductImages,
    addProductImage,
    deleteProductImage,
    assignCategoryToProduct,
    deleteProductCategory,
    fetchAllProductsAdmin
} = require("../controllers/products-controller");
const fetchUser = require("../middlewares/fetchUser");
const checkAdmin = require("../middlewares/checkAdmin");
const { upload } = require("../utils/cloudinary");

router.get("/", fetchAllProducts);
router.get("/:id", fetchProductById);
router.post("/admin", fetchUser, checkAdmin, fetchAllProductsAdmin);
router.post("/", fetchUser, checkAdmin, upload.array("images", 10), createProduct);
router.put("/:id", fetchUser, checkAdmin, updateProduct);
router.delete("/:id", fetchUser, checkAdmin, deleteProduct);

//  PRODUCT VARIANTS

router.get("/:productId/variants", fetchProductVariants);
router.post( "/:productId/variants", fetchUser, checkAdmin, createVariant );
router.put( "/:productId/variants/:variantId", fetchUser, checkAdmin, updateVariant );
router.delete( "/:productId/variants/:variantId", fetchUser, checkAdmin, deleteVariant );

//  PRODUCT IMAGES

router.get("/:productId/images", fetchProductImages);
router.post("/:productId/images", fetchUser, checkAdmin, upload.single("image"), addProductImage);
router.delete( "/:productId/images/:imageId", fetchUser, checkAdmin, deleteProductImage );

//  PRODUCT CATEGORIES
router.post( "/:productId/categories", fetchUser, checkAdmin, assignCategoryToProduct);
router.delete( "/:productId/categories/:categoryId", fetchUser, checkAdmin, deleteProductCategory );

module.exports = router;
