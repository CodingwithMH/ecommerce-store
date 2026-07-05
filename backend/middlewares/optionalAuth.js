const jwt = require("jsonwebtoken");

const optionalAuth = (req, res, next) => {
  try {
    const token =
      req.cookies?.token ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : null);
 
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded.user;
    }
  } catch {
    // ignore — treat as guest
  }
  next();
};

module.exports = optionalAuth;