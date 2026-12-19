const express = require("express");
const { handlePdfUpload } = require("../services/pdfService");
const { extractPdfData } = require("../controllers/pdfControllers");

const router = express.Router();

router.post("/api/extract-pdf", handlePdfUpload, extractPdfData);

module.exports = router;
