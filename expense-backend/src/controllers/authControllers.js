const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const User = require("../models/userModels");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate the form fields
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username.trim();

    // 2. Fix Sequelize 'where' and '[Op.or]' syntax
    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ email: normalizedEmail }, { username: normalizedUsername }],
      },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "A user with this username or email already exists",
      });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create & save the user in SQL
    const newUser = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = generateToken(newUser.id);

    // 4. Use 'newUser.id' instead of '_id'
    return res.status(201).json({
      success: true,
      message: "User registered successfully.",
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        isPremium: Boolean(newUser.isPremium),
      },
    });
  } catch (err) {
    console.error("Signup Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during signup.",
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 2. Find user by email
    const user = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 3. Compare provided password with stored hash
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "User not authorized",
      });
    }

    // 4. Update isLoggedIn status in MySQL
    await user.update({ isLoggedIn: true });

    const token = generateToken(user.id);

    return res.status(200).json({
      success: true,
      message: "User logged in successfully.",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isLoggedIn: user.isLoggedIn,
        isPremium: Boolean(user.isPremium),
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during login.",
    });
  }
};

const logout = async (req, res) => {
  try {
    const { id } = req.body;

    // Validate the user ID
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    // Find the user in MySQL by primary key
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if the user is already logged out
    if (!user.isLoggedIn) {
      return res.status(400).json({
        success: false,
        message: "User is already logged out",
      });
    }

    // Update isLoggedIn status in MySQL
    await user.update({ isLoggedIn: false });

    return res.status(200).json({
      success: true,
      message: "User logged out successfully.",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isLoggedIn: user.isLoggedIn,
        isPremium: Boolean(user.isPremium),
      },
    });
  } catch (err) {
    console.error("Logout Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during logout.",
    });
  }
};


module.exports = { signup, login, logout };
