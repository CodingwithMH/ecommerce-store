const { con } = require("../utils/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const sendMail = require("../utils/mailer");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const registerUser = async (req, res) => {
  try {
    const { first_name, last_name, email, password } = req.body;
    let salt = await bcrypt.genSalt(10);
    let hashed_password = await bcrypt.hash(password, salt);

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    let query =
      "INSERT INTO users (first_name,last_name,email,password_hash,reset_token,reset_token_expires_at) VALUES ($1,$2,$3,$4,$5,$6);";
    await con.query(query, [
      first_name,
      last_name,
      email,
      hashed_password,
      verificationToken,
      tokenExpiry,
    ]);
    const verificationLink = `${process.env.FRONTEND_URI}/verify-email?token=${verificationToken}`;
    const emailHtml = `
  <h1>Welcome!</h1>
  <p>Please click the link below to verify your email:</p>
  <a href="${verificationLink}">Verify Email</a>
`;
    await sendMail(email,"Email Verification", verificationLink);
    res.json({ message: "User Registered!" });
  } catch (err) {
    res.json({ message: err });
    console.log("Error in Creating User", err);
  }
};

const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ message: "Verification token is required." });
    }

    // Find user with this token and check if token hasn't expired
    const queryFindUser = `
      SELECT id FROM users 
      WHERE reset_token = $1 AND reset_token_expires_at > NOW();
    `;
    const result = await con.query(queryFindUser, [token]);

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Token is invalid or has expired." });
    }

    const userId = result.rows[0].id;

    // Update is_verified to true and clear out the token fields
    const queryVerify = `
      UPDATE users 
      SET is_verified = true, reset_token = NULL, reset_token_expires_at = NULL, updated_at = NOW() 
      WHERE id = $1;
    `;
    await con.query(queryVerify, [userId]);

    // Redirect to frontend or send success message
    res.json({ message: "Email verified successfully! You can now log in." });
  } catch (err) {
    console.error("Error in verifyEmail:", err);
    res.status(500).json({ message: "Internal server error during email verification." });
  }
};

const checkAuth = async (req, res) => {
  try {
    const { id } = req.user;

    const query = `
      SELECT
        id,
        first_name,
        last_name,
        email,
        is_admin,
        is_verified,
        created_at,
        updated_at
      FROM users
      WHERE id = $1;
    `;

    const result = await con.query(query, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        isAuthenticated: false,
        message: "User not found.",
      });
    }

    const user = result.rows[0];

    res.json({
      isAuthenticated: true,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        is_admin: user.is_admin,
        is_verified: user.is_verified,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    });
  } catch (error) {
    console.error("Check Auth Error:", error);
    res.status(500).json({
      isAuthenticated: false,
      message: "Internal server error.",
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const query = "SELECT * FROM users WHERE email = $1;";
    const result = await con.query(query, [email]);

    if (result.rows.length === 0) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const user = result.rows[0];

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password." });
    }
    const payload = {
      user: {
        id: user.id,
      },
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: 72000,
    });
    res.cookie("token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "None",
    });
    res.json({
      token: token,
      message: "Login successful!",
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        is_admin: user.is_admin
      },
    });
  } catch (error) {
    console.log("Login error", error);
    res.status(500).json({ error });
  }
};

const fetchAllUsers = async (req, res) => {
  try {
    let query = "SELECT * FROM users;";
    const results = await con.query(query);
    res.json({ results: results.rows });
  } catch (err) {
    console.log("Error in Creating User", err);
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    let query = `DELETE FROM users WHERE id=$1;`;
    await con
      .query(query, [id])
      .then(() => {
        res.json({ message: "User Deleted Successfully!" });
      })
      .catch((err) => {
        console.log("Error occured in delete query: ", err);
      });
  } catch (err) {
    console.log("Error in Deleting User", err);
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, password } = req.body;

    const hasFirstName = first_name && first_name.trim().length > 0;
    const hasLastName = last_name && last_name.trim().length > 0;
    const hasPassword = password && password.trim().length > 0;

    if (!hasFirstName && !hasLastName && !hasPassword) {
      return res.status(400).json({
        message: "Please provide at least one valid field to update.",
      });
    }

    // Dynamically build the SQL statement pieces
    let queryParts = [];
    let queryValues = [];
    let valuePlaceholderIndex = 1;

    if (hasFirstName) {
      queryParts.push(`first_name = $${valuePlaceholderIndex++}`);
      queryValues.push(first_name.trim());
    }

    if (hasLastName) {
      queryParts.push(`last_name = $${valuePlaceholderIndex++}`);
      queryValues.push(last_name.trim());
    }

    if (hasPassword) {
      const salt = await bcrypt.genSalt(10);
      const hashed_password = await bcrypt.hash(password, salt);
      queryParts.push(`password_hash = $${valuePlaceholderIndex++}`);
      queryValues.push(hashed_password);
    }

    queryValues.push(id);
    const idPlaceholderIndex = valuePlaceholderIndex;

    const finalQuery = `
    UPDATE users 
    SET ${queryParts.join(", ")}, updated_at = NOW() 
    WHERE id = $${idPlaceholderIndex};
    `;
    console.log("finalQuery", queryValues);

    const result = await con.query(finalQuery, queryValues);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "User account not found." });
    }
    res.json({ msg: "User Updated successfully" });
  } catch (err) {
    console.log("Error in Creating User", err);
  }
};

const logoutUser = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
    res.json({ msg: "Logged Out Successfully" });
  } catch (error) {
    res.status(500).json({ error });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    // Check if user exists first
    const userCheck = await con.query(
      "SELECT id FROM users WHERE email = $1;",
      [email],
    );
    if (userCheck.rows.length === 0) {
      return res
        .status(404)
        .json({ message: "No account found with that email address." });
    }

    // Generate a secure 64-character random hex token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Set expiration to 1 hour from now
    const resetTokenExpiresAt = new Date(Date.now() + 3600000);

    const query = `
      UPDATE users 
      SET reset_token = $1, reset_token_expires_at = $2 
      WHERE email = $3;
    `;
    await con.query(query, [resetToken, resetTokenExpiresAt, email]);
    const resetUrl = `${process.env.FRONTEND_URI}/reset-password/${resetToken}`;
    const html = `<h1>Password Reset Request</h1>
      <p>You requested to reset your password. Please click the link below to set a new password:</p>
      <a href="${resetUrl}" target="_blank" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
      <p>This link will expire in 1 hour.</p>
      <hr />
      <p>If you did not request this, please ignore this email.</p>
      `
    await sendMail(email, "Password Reset Request", html);

    res.json({ msg: "Email sent successfully" });
  } catch (err) {
    console.error("Error in forgotPassword:", err);
    return res
      .status(500)
      .json({ message: "Internal server error handling forgot password." });
  }
};

const resetPassword = async (req, res) => {
  const { token } = req.params;
  const { newPassword } = req.body;

  if (!token || !newPassword) {
    return res
      .status(400)
      .json({ message: "Token and new password are required fields." });
  }

  try {
    // Query to find a matching token where the expiration time is greater than 'NOW()'
    const queryFindUser = `
      SELECT id FROM users 
      WHERE reset_token = $1 AND reset_token_expires_at > NOW();
    `;
    const result = await con.query(queryFindUser, [token]);

    if (result.rows.length === 0) {
      return res
        .status(400)
        .json({ message: "Password reset token is invalid or has expired." });
    }

    const userId = result.rows[0].id;

    const salt = await bcrypt.genSalt(10);
    const hashed_password = await bcrypt.hash(newPassword, salt);

    const queryUpdatePassword = `
      UPDATE users 
      SET password_hash = $1, reset_token = NULL, reset_token_expires_at = NULL, updated_at = NOW() 
      WHERE id = $2;
    `;
    await con.query(queryUpdatePassword, [hashed_password, userId]);

    return res
      .status(200)
      .json({ message: "Password has been updated successfully!" });
  } catch (err) {
    console.error("Error in resetPassword:", err);
    return res
      .status(500)
      .json({ message: "Internal server error resetting password." });
  }
};

module.exports = {
  registerUser,
  fetchAllUsers,
  deleteUser,
  loginUser,
  updateUser,
  forgotPassword,
  resetPassword,
  verifyEmail,
  checkAuth
};
