const express = require("express");
const { userAuth } = require("../middlewares/authMiddleware");
const { handlePdfUpload } = require("../services/pdfService");
const {
  ingestOrders,
  importOrderPdf,
  getPlatformOrderExpenses,
  getPlatformOrderSummary,
} = require("../controllers/platformOrderControllers");

const router = express.Router();

router.post("/api/orders/ingest", userAuth, ingestOrders);
router.post("/api/orders/import-pdf", userAuth, handlePdfUpload, importOrderPdf);
router.get("/api/orders/expenses", userAuth, getPlatformOrderExpenses);
router.get("/api/orders/summary", userAuth, getPlatformOrderSummary);

module.exports = router;
