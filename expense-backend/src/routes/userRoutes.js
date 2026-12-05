const express = require("express");
const router = express.Router();
const { addUser, getUsers, getUserById } = require("../controllers/userControllers");

const { userAuth } = require('../middlewares/authMiddleware');

router.post("/user", userAuth, addUser);
router.get("/users", getUsers);
router.get("/users", getUsers);
router.get("/user/:id", getUserById);

module.exports = router;
