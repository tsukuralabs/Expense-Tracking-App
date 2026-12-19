const { extractTextFromPdfBuffer } = require("../services/pdfService");

// POST /api/extract-pdf
const extractPdfData = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No PDF file uploaded.",
      });
    }

    const extracted = await extractTextFromPdfBuffer(req.file.buffer);

    return res.status(200).json({
      success: true,
      ...extracted,
    });
  } catch (error) {
    console.error("PDF extraction error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to extract data from the PDF.",
    });
  }
};

module.exports = {
  extractPdfData,
};
