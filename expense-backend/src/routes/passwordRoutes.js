const express = require("express");
const router = express.Router();

const { forgotPassword, resetPassword } = require("../controllers/passwordControllers");

router.post("/password/forgotpassword", forgotPassword);
router.post("/password/resetPassword/:id", resetPassword);

module.exports = router;
