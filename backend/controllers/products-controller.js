const { con } = require("../utils/db");

const fetchAllProducts = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const values = [];
    let idx = 1;

    let query = `
      SELECT DISTINCT
        p.id, p.title, p.slug, p.description, p.base_price, p.is_active,p.created_at,
        v.name AS vendor_name,
        (SELECT url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = TRUE LIMIT 1) AS primary_image,
        ROUND(AVG(r.rating) FILTER (WHERE r.approved = TRUE), 1) AS avg_rating,
        COUNT(r.id) FILTER (WHERE r.approved = TRUE) AS review_count
      FROM products p
      JOIN vendors v ON v.id = p.vendor_id
      LEFT JOIN reviews r ON r.product_id = p.id
      LEFT JOIN product_categories pc ON pc.product_id = p.id
      LEFT JOIN categories c ON c.id = pc.category_id
      WHERE p.is_active = TRUE
    `;

    if (category) {
      query += ` AND c.slug = $${idx++}`;
      values.push(category);
    }
    if (search) {
      // Both placeholders use the same index, so we only increment idx once afterwards
      query += ` AND (p.title ILIKE $${idx} OR p.description ILIKE $${idx})`;
      values.push(`%${search}%`);
      idx++; 
    }

    // Explicitly grouping and ordering securely tracking idx
    query += `
      GROUP BY p.id, v.name
      ORDER BY p.created_at DESC
      LIMIT $${idx++} OFFSET $${idx++};
    `;
    values.push(parseInt(limit), offset);

    const result = await con.query(query, values);
    res.json({ products: result.rows, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error("fetchProducts:", err);
    res.status(500).json({ message: "Failed to fetch products." });
  }
};

const fetchProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await con.query(
      `SELECT p.*, v.name AS vendor_name
       FROM products p JOIN vendors v ON v.id = p.vendor_id
       WHERE p.id = $1 AND p.is_active = TRUE;`,
      [id]
    );
    if (!product.rows.length) return res.status(404).json({ message: "Product not found." });

    const [variants, images, categories, ratingRow] = await Promise.all([
      con.query(
        "SELECT * FROM product_variants WHERE product_id = $1 AND is_active = TRUE ORDER BY price ASC;",
        [id]
      ),
      con.query(
        "SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC;",
        [id]
      ),
      con.query(
        `SELECT c.id, c.name, c.slug FROM categories c
         JOIN product_categories pc ON pc.category_id = c.id
         WHERE pc.product_id = $1;`,
         [id]
      ),
      con.query(
        `SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews WHERE product_id = $1 AND approved = TRUE;`,
        [id]
      ),
    ]);

    res.json({
      product: {
        ...product.rows[0],
        variants: variants.rows,
        images: images.rows,
        categories: categories.rows,
        avg_rating: ratingRow.rows[0].avg_rating || 0,
        review_count: parseInt(ratingRow.rows[0].review_count) || 0,
      },
    });
  } catch (err) {
    console.error("fetchProduct:", err);
    res.status(500).json({ message: "Failed to fetch product." });
  }
};

// Renamed from fetchAllProductsAdmin to reflect its true purpose
const createProduct = async (req, res) => {
  try {
    const { vendor_id, title, slug, description, base_price, category_ids = [], variants = [], images = [] } = req.body;
    if (!vendor_id || !title || !slug || base_price === undefined) {
      return res.status(400).json({ message: "vendor_id, title, slug and base_price are required." });
    }

    await con.query("BEGIN");

    const prod = await con.query(
      `INSERT INTO products (vendor_id, title, slug, description, base_price)
       VALUES ($1, $2, $3, $4, $5) RETURNING *;`,
      [vendor_id, title, slug, description || null, base_price]
    );
    const productId = prod.rows[0].id;

    // Optimized sequential operations (Batching alternative can be applied if payloads are massive)
    for (const v of variants) {
      await con.query(
        `INSERT INTO product_variants (product_id, sku, size, color, material, price, stock)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [productId, v.sku, v.size || null, v.color || null, v.material || null, v.price, v.stock || 0]
      );
    }

    for (const img of images) {
      await con.query(
        `INSERT INTO product_images (product_id, url, alt_text, is_primary, sort_order)
         VALUES ($1, $2, $3, $4, $5);`,
        [productId, img.url, img.alt_text || null, img.is_primary || false, img.sort_order || 0]
      );
    }

    for (const catId of category_ids) {
      await con.query(
        "INSERT INTO product_categories (product_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;",
        [productId, catId]
      );
    }

    await con.query("COMMIT");
    res.status(201).json({ message: "Product created.", product: prod.rows[0] });
  } catch (err) {
    await con.query("ROLLBACK");
    if (err.code === "23505") return res.status(409).json({ message: "Slug or SKU already exists." });
    console.error("createProduct:", err);
    res.status(500).json({ message: "Failed to create product." });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { title, slug, description, base_price, is_active } = req.body;
    const result = await con.query(
      `UPDATE products
       SET title       = COALESCE($1, title),
           slug        = COALESCE($2, slug),
           description = COALESCE($3, description),
           base_price  = COALESCE($4, base_price),
           is_active   = COALESCE($5, is_active),
           updated_at  = NOW()
       WHERE id = $6 RETURNING *;`,
      [title, slug, description, base_price, is_active, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product updated.", product: result.rows[0] });
  } catch (err) {
    console.error("updateProduct:", err);
    res.status(500).json({ message: "Failed to update product." });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const result = await con.query(
      "UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING id;",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product deactivated." });
  } catch (err) {
    console.error("deleteProduct:", err);
    res.status(500).json({ message: "Failed to delete product." });
  }
};

const fetchProductVariants = async (req, res) => {
  try {
    const result = await con.query(
      "SELECT * FROM product_variants WHERE product_id = $1 AND is_active = TRUE;",
      [req.params.productId]
    );
    res.json({ variants: result.rows });
  } catch (err) {
    console.error("fetchVariants:", err);
    res.status(500).json({ message: "Failed to fetch variants." });
  }
};

const createVariant = async (req, res) => {
  try {
    const { sku, size, color, material, price, stock } = req.body;
    if (!sku || price === undefined) return res.status(400).json({ message: "SKU and price are required." });
    const result = await con.query(
      `INSERT INTO product_variants (product_id, sku, size, color, material, price, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;`,
      [req.params.productId, sku, size || null, color || null, material || null, price, stock || 0]
    );
    res.status(201).json({ message: "Variant created.", variant: result.rows[0] });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ message: "SKU already exists." });
    console.error("createVariant:", err);
    res.status(500).json({ message: "Failed to create variant." });
  }
};

const updateVariant = async (req, res) => {
  try {
    const { sku, size, color, material, price, stock, is_active } = req.body;
    const result = await con.query(
      `UPDATE product_variants
       SET sku       = COALESCE($1, sku),
           size      = COALESCE($2, size),
           color     = COALESCE($3, color),
           material  = COALESCE($4, material),
           price     = COALESCE($5, price),
           stock     = COALESCE($6, stock),
           is_active = COALESCE($7, is_active),
           updated_at = NOW()
       WHERE id = $8 AND product_id = $9 RETURNING *;`,
      [sku, size, color, material, price, stock, is_active, req.params.variantId, req.params.productId]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Variant not found." });
    res.json({ message: "Variant updated.", variant: result.rows[0] });
  } catch (err) {
    console.error("updateVariant:", err);
    res.status(500).json({ message: "Failed to update variant." });
  }
};

const deleteVariant = async (req, res) => {
  try {
    const result = await con.query(
      "UPDATE product_variants SET is_active = FALSE WHERE id = $1 AND product_id = $2 RETURNING id;",
      [req.params.variantId, req.params.productId]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Variant not found." });
    res.json({ message: "Variant deactivated." });
  } catch (err) {
    console.error("deleteVariant:", err);
    res.status(500).json({ message: "Failed to delete variant." });
  }
};

const fetchProductImages = async (req, res) => {
  try {
    const result = await con.query(
      "SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC;",
      [req.params.productId]
    );
    res.json({ images: result.rows });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch images." });
  }
};

const addProductImage = async (req, res) => {
  try {
    const { alt_text, is_primary, sort_order } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: "No image file uploaded." });
    }

    // Capture the direct secure HTTPS link generated by Cloudinary storage
    const cloudinaryUrl = req.file.path;

    // Check if any primary image already exists for fallback logic
    const primaryCheck = await con.query(
      "SELECT id FROM product_images WHERE product_id = $1 AND is_primary = TRUE LIMIT 1;",
      [req.params.productId]
    );
    
    // Parse the boolean and integers safely out of multipart text strings
    const isPrimaryBool = is_primary === "true" || is_primary === true;
    const absolutePrimary = isPrimaryBool || primaryCheck.rows.length === 0;
    const parsedSortOrder = parseInt(sort_order, 10) || 0;

    if (absolutePrimary) {
      await con.query(
        "UPDATE product_images SET is_primary = FALSE WHERE product_id = $1;",
        [req.params.productId]
      );
    }

    const result = await con.query(
      `INSERT INTO product_images (product_id, url, alt_text, is_primary, sort_order)
       VALUES ($1, $2, $3, $4, $5) RETURNING *;`,
      [req.params.productId, cloudinaryUrl, alt_text || null, absolutePrimary, parsedSortOrder] // Fixed variable mapping here
    );
    res.status(201).json({ message: "Image added.", image: result.rows[0] });
  } catch (err) {
    console.error("addImage:", err);
    res.status(500).json({ message: "Failed to add image." });
  }
};

const deleteProductImage = async (req, res) => {
  try {
    const result = await con.query(
      "DELETE FROM product_images WHERE id = $1 AND product_id = $2 RETURNING id;",
      [req.params.imageId, req.params.productId]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Image not found." });
    res.json({ message: "Image deleted." });
  } catch (err) {
    console.error("deleteImage:", err);
    res.status(500).json({ message: "Failed to delete image." });
  }
};

const assignCategoryToProduct = async (req, res) => {
  try {
    const { category_id } = req.body;
    await con.query(
      "INSERT INTO product_categories (product_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;",
      [req.params.productId, category_id]
    );
    res.status(201).json({ message: "Category assigned to product." });
  } catch (err) {
    console.error("assignCategory:", err);
    res.status(500).json({ message: "Failed to assign category." });
  }
};

const deleteProductCategory = async (req, res) => {
  try {
    await con.query(
      "DELETE FROM product_categories WHERE product_id = $1 AND category_id = $2;",
      [req.params.productId, req.params.categoryId]
    );
    res.json({ message: "Category removed from product." });
  } catch (err) {
    console.error("removeCategory:", err);
    res.status(500).json({ message: "Failed to remove category." });
  }
};

const fetchAllProductsAdmin = async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const values = [];
    let idx = 1;

    let query = `
      SELECT 
        p.id, 
        p.title, 
        p.slug, 
        p.base_price, 
        p.is_active, 
        p.created_at,
        p.updated_at,
        v.name AS vendor_name,
        COALESCE(SUM(pv.stock), 0) AS total_stock,
        COUNT(DISTINCT pv.id) AS variant_count
      FROM products p
      JOIN vendors v ON v.id = p.vendor_id
      LEFT JOIN product_variants pv ON pv.product_id = p.id
      WHERE 1=1
    `; // "WHERE 1=1" is a clean SQL trick to easily append "AND" statements dynamically

    // Admins need to search everything, even hidden/inactive products
    if (search && search?.length>0) {
      query += ` AND (p.title ILIKE $${idx} OR p.slug ILIKE $${idx} OR p.id::text = $${idx})`;
      values.push(`%${search}%`);
      idx++;
    }

    query += `
      GROUP BY p.id, v.name
      ORDER BY p.updated_at DESC
      LIMIT $${idx++} OFFSET $${idx++};
    `;
    values.push(parseInt(limit), offset);

    const result = await con.query(query, values);
    
    res.json({ 
      products: result.rows, 
      page: parseInt(page), 
      limit: parseInt(limit) 
    });
  } catch (err) {
    console.error("fetchAllProductsAdmin:", err);
    res.status(500).json({ message: "Failed to fetch admin dashboard products." });
  }
};

module.exports = {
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
};