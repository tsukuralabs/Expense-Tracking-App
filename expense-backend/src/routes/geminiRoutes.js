const express = require("express");
const router = express.Router();
const {
  askGemini,
  suggestCategory,
} = require("../controllers/geminiControllers");

router.post("/gemini/ask", askGemini);
router.post("/gemini/suggest-category", suggestCategory);

module.exports = router;
