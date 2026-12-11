const sequelize = require("../config/db");
const { User } = require("../models/associations");

// Add a new user
// POST /user
const addUser = async (req, res) => {
  let t;
  try {
    const { username, email, password, currency } = req.body || {};

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide username, email, and password." });
    }

    t = await sequelize.transaction();

    const existingUser = await User.findOne({
      where: { email },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (existingUser) {
      await t.rollback();
      return res
        .status(400)
        .json({ success: false, message: "User with this email already exists." });
    }

    const user = await User.create(
      {
        username,
        email,
        password,
        currency: currency || "INR",
      },
      { transaction: t },
    );

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "User added successfully",
      user,
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res
        .status(400)
        .json({ success: false, message: "User with this email already exists." });
    }

    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Get all users
// GET /users or GET /user
const getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "username", "email", "currency", "isPremium", "createdAt"],
      order: [["id", "ASC"]],
    });
    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Get a single user by ID
// GET /user/:id
const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ["id", "username", "email", "currency", "isPremium", "createdAt"],
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

module.exports = {
  addUser,
  getUsers,
  getUserById,
};
