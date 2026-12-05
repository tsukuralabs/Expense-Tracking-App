const express = require("express");
const router = express.Router();
const { askGemini } = require("../controllers/geminiControllers");

router.post("/gemini/ask", askGemini);

module.exports = router;
