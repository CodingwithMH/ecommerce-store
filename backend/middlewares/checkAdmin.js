const { con } = require("../utils/db");
const checkAdmin = async (req, res, next) => {
  try {
    const result = await con.query(
      "SELECT is_admin FROM users WHERE id = $1;",
      [req.user.id]
    );
    if (!result.rows[0]?.is_admin) {
      return res.status(403).json({ message: "Admin access required." });
    }
    next();
  } catch (err) {
    return res.status(500).json({ message: "Server error during authorization." });
  }
};

module.exports = checkAdmin;