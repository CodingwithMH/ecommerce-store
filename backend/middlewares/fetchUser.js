const jwt = require("jsonwebtoken");

const fetchUser = async (req, res, next) => {
    try {
        let token =
  req.cookies.token ||
  req.header("Authorization");
  if (!token) {
      return res.status(401).json({ msg: "Invalid token" });
    }
    token = token.replaceAll("Bearer ","");
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;
        next();
    } catch (error) {
        console.log('error', error)
        res.status(401).json({ msg: "Invalid Token" });
    }
}

module.exports = fetchUser