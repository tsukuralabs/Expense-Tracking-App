const express = require('express');
const authRouter = express.Router();

const { signup, logout, login } = require("../controllers/authControllers");

authRouter.post("/signup", signup);
// authRouter.post("/logout", logout);
// authRouter.post("/login", login);

module.exports = authRouter;