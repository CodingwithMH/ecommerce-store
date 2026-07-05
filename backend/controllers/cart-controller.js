const { resolveCart } = require("../helpers/cart-helpers");
const { con } = require("../utils/db");

const fetchCart = async (req, res) => {
  try {
    const { cartId, sessionToken } = await resolveCart(req);

    const items = await con.query(
      `SELECT
         ci.id, ci.quantity,
         pv.id AS variant_id, pv.sku, pv.size, pv.color, pv.price, pv.stock,
         p.id AS product_id, p.title, p.slug,
         (SELECT url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = TRUE LIMIT 1) AS image
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       WHERE ci.cart_id = $1;`,
      [cartId]
    );

    const coupon = await con.query(
      `SELECT c.code, c.discount_type, c.value
       FROM carts ca JOIN coupons c ON c.id = ca.coupon_id
       WHERE ca.id = $1;`,
      [cartId]
    );

    const subtotal = items.rows.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0);
    let discount = 0;
    if (coupon.rows.length) {
      const cp = coupon.rows[0];
      discount = cp.discount_type === "flat"
        ? Math.min(parseFloat(cp.value), subtotal)
        : (subtotal * parseFloat(cp.value)) / 100;
    }

    const headers = sessionToken ? { "X-Cart-Token": sessionToken } : {};
    res.set(headers).json({
      cart_id: cartId,
      session_token: sessionToken,
      items: items.rows,
      coupon: coupon.rows[0] || null,
      subtotal: subtotal.toFixed(2),
      discount: discount.toFixed(2),
      total: (subtotal - discount).toFixed(2),
    });
  } catch (err) {
    console.error("fetchCart:", err);
    res.status(500).json({ message: "Failed to fetch cart." });
  }
}

const addCartItem = async (req, res) => {
  try {
    const { variant_id, quantity = 1 } = req.body;
    if (!variant_id || quantity < 1) return res.status(400).json({ message: "Valid variant_id and quantity are required." });

    const varResult = await con.query(
      "SELECT id, stock FROM product_variants WHERE id = $1 AND is_active = TRUE;",
      [variant_id]
    );
    if (!varResult.rows.length) return res.status(404).json({ message: "Variant not found." });
    
    const stockAvailable = varResult.rows[0].stock;
    const { cartId, sessionToken } = await resolveCart(req);

    // Check what's currently in the cart to validate combined stock
    const existing = await con.query(
      "SELECT quantity FROM cart_items WHERE cart_id = $1 AND variant_id = $2;",
      [cartId, variant_id]
    );
    
    const currentQty = existing.rows.length ? existing.rows[0].quantity : 0;
    if (currentQty + quantity > stockAvailable) {
      return res.status(400).json({ message: `Cannot add requested quantity. Only ${stockAvailable - currentQty} more units can be added.` });
    }

    // Atomic Upsert
    await con.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity) 
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, variant_id) 
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity;`,
      [cartId, variant_id, quantity]
    );

    const headers = sessionToken ? { "X-Cart-Token": sessionToken } : {};
    res.set(headers).status(201).json({ message: "Item added to cart." });
  } catch (err) {
    console.error("addCartItem:", err);
    res.status(500).json({ message: "Failed to add item to cart." });
  }
}

const syncCart = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Must be logged in to sync cart." });

  const { session_token } = req.body;
  if (!session_token) return res.status(400).json({ message: "session_token is required." });

  try {
    // Start Transaction
    await con.query("BEGIN");

    const guestCart = await con.query("SELECT id FROM carts WHERE session_token = $1;", [session_token]);
    if (!guestCart.rows.length) {
      await con.query("COMMIT");
      return res.json({ message: "No guest cart found to sync." });
    }

    const guestCartId = guestCart.rows[0].id;
    let userCart = await con.query("SELECT id FROM carts WHERE user_id = $1;", [req.user.id]);
    
    if (!userCart.rows.length) {
      // If user has no cart, simply transfer ownership of the guest cart
      await con.query(
        "UPDATE carts SET user_id = $1, session_token = NULL WHERE id = $2;",
        [req.user.id, guestCartId]
      );
      await con.query("COMMIT");
      return res.json({ message: "Cart synced successfully." });
    }

    const userCartId = userCart.rows[0].id;

    // Merge via SQL instead of a slow JS loop
    await con.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity)
       SELECT $1, variant_id, quantity FROM cart_items WHERE cart_id = $2
       ON CONFLICT (cart_id, variant_id) 
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity;`,
      [userCartId, guestCartId]
    );

    // CRITICAL BUGFIX: Delete items from guest cart first to satisfy foreign keys
    await con.query("DELETE FROM cart_items WHERE cart_id = $1;", [guestCartId]);
    await con.query("DELETE FROM carts WHERE id = $1;", [guestCartId]);

    await con.query("COMMIT");
    res.json({ message: "Cart synced successfully." });
  } catch (err) {
    await con.query("ROLLBACK");
    console.error("syncCart:", err);
    res.status(500).json({ message: "Failed to sync cart." });
  }
}

const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1) return res.status(400).json({ message: "Quantity must be at least 1." });

    const { cartId } = await resolveCart(req);

    // Verify item belongs to this cart
    const item = await con.query(
      `SELECT ci.id, ci.variant_id, pv.stock
       FROM cart_items ci JOIN product_variants pv ON pv.id = ci.variant_id
       WHERE ci.id = $1 AND ci.cart_id = $2;`,
      [req.params.itemId, cartId]
    );
    if (!item.rows.length) return res.status(404).json({ message: "Cart item not found." });

    if (quantity > item.rows[0].stock) {
      return res.status(400).json({
        message: `Only ${item.rows[0].stock} units available in stock.`,
      });
    }

    await con.query("UPDATE cart_items SET quantity = $1 WHERE id = $2;", [quantity, req.params.itemId]);
    res.json({ message: "Cart item updated." });
  } catch (err) {
    console.error("updateCartItem:", err);
    res.status(500).json({ message: "Failed to update cart item." });
  }
}

const removeCartItem = async (req, res) => {
  try {
    const { cartId } = await resolveCart(req);
    const result = await con.query(
      "DELETE FROM cart_items WHERE id = $1 AND cart_id = $2 RETURNING id;",
      [req.params.itemId, cartId]
    );
    if (!result.rows.length) return res.status(404).json({ message: "Cart item not found." });
    res.json({ message: "Item removed from cart." });
  } catch (err) {
    console.error("removeCartItem:", err);
    res.status(500).json({ message: "Failed to remove item." });
  }
}

const clearCart = async (req, res) => {
  try {
    const { cartId } = await resolveCart(req);
    await con.query("DELETE FROM cart_items WHERE cart_id = $1;", [cartId]);
    await con.query("UPDATE carts SET coupon_id = NULL WHERE id = $1;", [cartId]);
    res.json({ message: "Cart cleared." });
  } catch (err) {
    console.error("clearCart:", err);
    res.status(500).json({ message: "Failed to clear cart." });
  }
}

const applyCoupon = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: "Coupon code is required." });

    const couponResult = await con.query(
      `SELECT * FROM coupons
       WHERE code = $1
         AND is_active = TRUE
         AND (expires_at IS NULL OR expires_at > NOW())
         AND (usage_limit IS NULL OR used_count < usage_limit);`,
      [code]
    );
    if (!couponResult.rows.length) return res.status(400).json({ message: "Invalid or expired coupon code." });

    const coupon = couponResult.rows[0];

    // If logged-in, check one-per-user rule
    if (req.user) {
      const usageCheck = await con.query(
        "SELECT id FROM coupon_usages WHERE coupon_id = $1 AND user_id = $2;",
        [coupon.id, req.user.id]
      );
      if (usageCheck.rows.length) {
        return res.status(400).json({ message: "You have already used this coupon." });
      }
    }

    const { cartId } = await resolveCart(req);
    await con.query("UPDATE carts SET coupon_id = $1 WHERE id = $2;", [coupon.id, cartId]);

    res.json({
      message: "Coupon applied.",
      coupon: { code: coupon.code, discount_type: coupon.discount_type, value: coupon.value },
    });
  } catch (err) {
    console.error("applyCoupon:", err);
    res.status(500).json({ message: "Failed to apply coupon." });
  }
}

const removeCoupon = async (req, res) => {
  try {
    const { cartId } = await resolveCart(req);
    await con.query("UPDATE carts SET coupon_id = NULL WHERE id = $1;", [cartId]);
    res.json({ message: "Coupon removed." });
  } catch (err) {
    res.status(500).json({ message: "Failed to remove coupon." });
  }
}

module.exports = {
    fetchCart,
    addCartItem,
    updateCartItem,
    removeCartItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    syncCart
}