const { extractTextFromPdfBuffer } = require("../services/pdfService");
const {
  SUPPORTED_PLATFORMS,
  parseOrderPayload,
  parseCsvOrders,
} = require("../services/orderParserService");
const {
  savePlatformOrders,
  getPlatformExpenses,
  getPlatformSummary,
} = require("../services/platformOrderService");

const PARSE_CONCURRENCY = 5;

const parseBatchConcurrently = async (rawItems, defaultSource) => {
  const results = new Array(rawItems.length);
  let cursor = 0;

  const worker = async () => {
    while (cursor < rawItems.length) {
      const idx = cursor;
      cursor += 1;
      const item =
        typeof rawItems[idx] === "string" ? { text: rawItems[idx] } : rawItems[idx];
      try {
        const parsed = await parseOrderPayload(item, { defaultSource });
        results[idx] = { ok: true, data: parsed };
      } catch (err) {
        results[idx] = { ok: false, error: err.message };
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(PARSE_CONCURRENCY, rawItems.length) },
    () => worker(),
  );
  await Promise.all(workers);

  const parsedOrders = [];
  const failed = [];
  results.forEach((entry, index) => {
    if (entry.ok) {
      parsedOrders.push(entry.data);
    } else {
      failed.push({ index, error: entry.error });
    }
  });

  return { parsedOrders, failed };
};

// POST /api/orders/ingest
// Accepts single order/SMS/notification text, bulk messages/orders array, or CSV text
const ingestOrders = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const body = req.body || {};
    const allowDuplicate = Boolean(body.allowDuplicate);

    let rawItems = [];
    if (Array.isArray(body.orders)) {
      rawItems = body.orders;
    } else if (Array.isArray(body.messages)) {
      rawItems = body.messages;
    } else if (typeof body.csv === "string" && body.csv.trim()) {
      rawItems = parseCsvOrders(body.csv);
    } else if (
      body.text ||
      body.message ||
      (body.platform && body.amount !== undefined)
    ) {
      rawItems = [body];
    } else {
      return res.status(400).json({
        success: false,
        message:
          "Provide text/message, platform & amount, orders[], messages[], or csv.",
      });
    }

    if (rawItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No order records provided.",
      });
    }

    const { parsedOrders, failed } = await parseBatchConcurrently(
      rawItems,
      body.source || "webhook",
    );

    if (parsedOrders.length === 0) {
      return res.status(400).json({
        success: false,
        message: failed[0]?.error || "Failed to parse order data.",
        failed,
      });
    }

    const { created, skipped, addedTotal } = await savePlatformOrders(
      userId,
      parsedOrders,
      { allowDuplicate },
    );

    return res.status(created.length > 0 ? 201 : 200).json({
      success: true,
      message: `Imported ${created.length} platform order(s) into expenses.`,
      addedTotal,
      created,
      skipped,
      failed,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to ingest platform orders.",
    });
  }
};

// POST /api/orders/import-pdf
// Parses an uploaded Blinkit/Zepto/Flipkart/Flipkart Minutes/Amazon PDF invoice into expenses
const importOrderPdf = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No PDF file uploaded.",
      });
    }

    const extracted = await extractTextFromPdfBuffer(req.file.buffer);
    if (!extracted.text) {
      return res.status(400).json({
        success: false,
        message: "No readable text found in the uploaded PDF.",
      });
    }

    const parsed = await parseOrderPayload(
      {
        text: extracted.text,
        platform: req.body?.platform,
        amount: req.body?.amount,
        date: req.body?.date,
        orderId: req.body?.orderId,
        description: req.body?.description,
        source: "pdf",
      },
      { defaultSource: "pdf" },
    );

    const { created, skipped, addedTotal } = await savePlatformOrders(
      userId,
      [parsed],
      { allowDuplicate: Boolean(req.body?.allowDuplicate) },
    );

    if (created.length === 0 && skipped.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Order from this PDF is already recorded in expenses.",
        parsed,
        skipped,
      });
    }

    return res.status(201).json({
      success: true,
      message: "PDF order imported into expenses.",
      addedTotal,
      expense: created[0],
      pdf: {
        pages: extracted.pages,
        metadata: extracted.metadata,
      },
    });
  } catch (error) {
    const status = error.statusCode || (error.message?.startsWith("Could not") ? 400 : 500);
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to import PDF order.",
    });
  }
};

// GET /api/orders/expenses
// Returns categorized platform expenses enriched with date, day, month, and year
const getPlatformOrderExpenses = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const result = await getPlatformExpenses(userId, req.query || {});
    return res.status(200).json({
      success: true,
      supportedPlatforms: SUPPORTED_PLATFORMS,
      ...result,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch platform expenses.",
    });
  }
};

// GET /api/orders/summary
// Returns spending categorized by platform and grouped by date, day, month, and year
const getPlatformOrderSummary = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const summary = await getPlatformSummary(userId, req.query || {});

    return res.status(200).json({
      success: true,
      supportedPlatforms: SUPPORTED_PLATFORMS,
      ...summary,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to build platform expense summary.",
    });
  }
};

module.exports = {
  ingestOrders,
  importOrderPdf,
  getPlatformOrderExpenses,
  getPlatformOrderSummary,
};
