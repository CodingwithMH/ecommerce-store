const { con } = require("../utils/db");
const { v4: uuidv4 } = require("uuid");

const resolveCart = async (req) => {
  if (req.user) {
    // Logged-in user: Upsert style ensures concurrency safety
    let result = await con.query(
      `INSERT INTO carts (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW() 
       RETURNING id;`, 
      [req.user.id]
    );
    return { cartId: result.rows[0].id, sessionToken: null };
  }

  // Guest
  const sessionToken = req.headers["x-cart-token"] || uuidv4();
  
  let result = await con.query(
    `INSERT INTO carts (session_token) VALUES ($1)
     ON CONFLICT (session_token) DO UPDATE SET updated_at = NOW()
     RETURNING id;`,
    [sessionToken]
  );
  
  return { cartId: result.rows[0].id, sessionToken };
};

async function getCartForRequest(req) {
  let cartResult;
  // Bugfix safety: ensure req.user exists before reading .id
  if (req.user && req.user.id) {
    cartResult = await con.query(`SELECT * FROM carts WHERE user_id = $1 LIMIT 1`, [req.user.id]);
  } else if (req.sessionToken) {
    cartResult = await con.query(`SELECT * FROM carts WHERE session_token = $1 LIMIT 1`, [req.sessionToken]);
  } else {
    return null;
  }
  return cartResult.rows[0] || null;
}

module.exports = { resolveCart, getCartForRequest };