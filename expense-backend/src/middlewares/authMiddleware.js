const jwt = require("jsonwebtoken");
const User = require("../models/userModels");

const userAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    // verify the token or decode the token
    const isTokenValid = await jwt.verify(token, process.env.JWT_SECRET);
    // console.log('decode token', isTokenValid);

    const { id } = isTokenValid;
    // console.log('user _iddddd', id);

    const user = await User.findByPk(id);
    // console.log('user in userAuth', user);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    req.user = user;

    next();

  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or expire token",
    });
  }
};

module.exports = {
  userAuth,
};
