const { User } = require("../models/associations");

// Add a new user
// POST /user
const addUser = async (req, res) => {
  try {
    const { username, email, password, currency } = req.body;

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide username, email, and password." });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "User with this email already exists." });
    }

    const user = await User.create({
      username,
      email,
      password,
      currency: currency || "INR",
    });

    res.status(201).json({
      success: true,
      message: "User added successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Get all users
// GET /users or GET /user
const getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "username", "email", "currency", "createdAt"],
      order: [["id", "ASC"]],
    });
    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

module.exports = {
  addUser,
  getUsers,
};
