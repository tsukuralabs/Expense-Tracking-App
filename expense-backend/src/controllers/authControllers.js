const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const sequelize = require("../config/db");
const User = require("../models/userModels");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const signup = async (req, res) => {
  let t;
  try {
    const { username, email, password } = req.body || {};

    // Validate the form fields before starting a transaction
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username.trim();

    // Hash the password before acquiring a DB transaction/lock
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    t = await sequelize.transaction();

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ email: normalizedEmail }, { username: normalizedUsername }],
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (existingUser) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: "A user with this username or email already exists",
      });
    }

    // Create & save the user in SQL atomically
    const newUser = await User.create(
      {
        username: normalizedUsername,
        email: normalizedEmail,
        password: hashedPassword,
      },
      { transaction: t },
    );

    await t.commit();

    const token = generateToken(newUser.id);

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
    if (t && !t.finished) {
      await t.rollback();
    }

    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "A user with this username or email already exists",
      });
    }

    console.error("Signup Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during signup.",
    });
  }
};

const login = async (req, res) => {
  let t;
  try {
    const { email, password } = req.body || {};

    // 1. Validate email & password before starting a transaction
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 2. Find user by email and verify password outside the write lock
    const user = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "User not authorized",
      });
    }

    // 3. Lock user row and update isLoggedIn inside a transaction
    t = await sequelize.transaction();

    const lockedUser = await User.findByPk(user.id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!lockedUser) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await lockedUser.update({ isLoggedIn: true }, { transaction: t });
    await t.commit();

    const token = generateToken(lockedUser.id);

    return res.status(200).json({
      success: true,
      message: "User logged in successfully.",
      token,
      user: {
        id: lockedUser.id,
        username: lockedUser.username,
        email: lockedUser.email,
        isLoggedIn: lockedUser.isLoggedIn,
        isPremium: Boolean(lockedUser.isPremium),
      },
    });
  } catch (err) {
    if (t && !t.finished) {
      await t.rollback();
    }

    console.error("Login Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during login.",
    });
  }
};

const logout = async (req, res) => {
  let t;
  try {
    const { id } = req.body || {};

    // Validate the user ID before starting a transaction
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    t = await sequelize.transaction();

    // Lock the user row in MySQL so concurrent logout requests are serialized
    const user = await User.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if the user is already logged out
    if (!user.isLoggedIn) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "User is already logged out",
      });
    }

    // Update isLoggedIn status in MySQL atomically
    await user.update({ isLoggedIn: false }, { transaction: t });
    await t.commit();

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
    if (t && !t.finished) {
      await t.rollback();
    }

    console.error("Logout Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during logout.",
    });
  }
};


module.exports = { signup, login, logout };
