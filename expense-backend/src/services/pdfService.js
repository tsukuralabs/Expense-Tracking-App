const multer = require("multer");
const { PDFParse } = require("pdf-parse");

// Store uploaded files in memory buffer rather than saving to disk
const uploadPdf = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed"), false);
        }
    },
});

const uploadSinglePdf = uploadPdf.single("pdfFile");

const handlePdfUpload = (req, res, next) => {
    uploadSinglePdf(req, res, (err) => {
        if (err) {
            return res.status(400).json({
                success: false,
                error: err.message || "Invalid file upload.",
            });
        }
        next();
    });
};

const extractTextFromPdfBuffer = async (buffer) => {
    const parser = new PDFParse({ data: buffer });
    try {
        const infoResult = await parser.getInfo();
        const textResult = await parser.getText({ pageJoiner: "" });
        return {
            pages: textResult.total,
            metadata: infoResult.info || {},
            text: (textResult.text || "").trim(),
        };
    } finally {
        await parser.destroy().catch(() => {});
    }
};

module.exports = {
    handlePdfUpload,
    extractTextFromPdfBuffer,
};