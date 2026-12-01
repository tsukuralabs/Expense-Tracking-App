const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const User = require("../models/userModels");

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

    // 4. Use 'newUser.id' instead of '_id'
    return res.status(201).json({
      success: true,
      message: "User registered successfully.",
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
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

module.exports = { signup };
