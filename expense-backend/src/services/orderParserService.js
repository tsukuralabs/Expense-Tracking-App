const ai = require("../config/gemini");

const SUPPORTED_PLATFORMS = [
  "Blinkit",
  "Zepto",
  "Flipkart Minutes",
  "Flipkart",
  "Amazon",
];

const PLATFORM_RULES = [
  {
    platform: "Flipkart Minutes",
    patterns: [
      /\bflipkart\s*minutes\b/i,
      /\bfk\s*minutes\b/i,
      /\bminutes\s*by\s*flipkart\b/i,
    ],
  },
  {
    platform: "Blinkit",
    patterns: [/\bblinkit\b/i, /\bblink\s*commerce\b/i, /\bgrofers\b/i],
  },
  {
    platform: "Zepto",
    patterns: [/\bzepto\b/i, /\bzeptonow\b/i, /\bkiranakart\b/i],
  },
  {
    platform: "Flipkart",
    patterns: [/\bflipkart\b/i, /\bflipkar\b/i, /\bekart\b/i],
  },
  {
    platform: "Amazon",
    patterns: [/\bamazon(?:\.in)?\b/i, /\bamzn\b/i, /\bamazon\s*pay\b/i],
  },
];

const MONTH_MAP = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const pad2 = (n) => String(n).padStart(2, "0");

const isValidYmd = (year, month, day) => {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
};

const formatYmd = (year, month, day) => `${year}-${pad2(month)}-${pad2(day)}`;

const normalizeYear = (rawYear) => {
  const num = Number(rawYear);
  if (String(rawYear).length === 2) {
    return 2000 + num;
  }
  return num;
};

const getTodayIstYmd = () => {
  const now = new Date();
  const istMs = now.getTime() + 330 * 60 * 1000;
  const ist = new Date(istMs);
  return formatYmd(ist.getUTCFullYear(), ist.getUTCMonth() + 1, ist.getUTCDate());
};

const normalizePlatformName = (value) => {
  const input = String(value || "").trim();
  if (!input) return null;

  for (const rule of PLATFORM_RULES) {
    if (rule.patterns.some((rx) => rx.test(input))) {
      return rule.platform;
    }
  }
  return null;
};

const extractPlatform = (text, hint) => {
  const fromHint = normalizePlatformName(hint);
  if (fromHint) return fromHint;
  return normalizePlatformName(text);
};

const parseAmountValue = (raw) => {
  if (raw === undefined || raw === null) return null;
  const cleaned = String(raw).replace(/,/g, "").trim();
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number(num.toFixed(2));
};

const extractAmount = (text) => {
  const source = String(text || "");
  if (!source) return null;

  const prioritizedPatterns = [
    /(?:grand\s*total|invoice\s*(?:value|total|amount)|order\s*(?:total|amount|value)|total\s*(?:amount|payable|paid)|amount\s*paid|net\s*amount)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi,
    /(?:paid|debited|spent|charged|bill(?:\s*of)?)\s*(?:of|for)?\s*(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi,
    /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi,
  ];

  for (const rx of prioritizedPatterns) {
    const matches = [...source.matchAll(rx)];
    if (matches.length > 0) {
      // For invoices with subtotals before grand total, the last prioritized match is usually the final total
      const lastMatch = matches[matches.length - 1];
      const parsed = parseAmountValue(lastMatch[1]);
      if (parsed !== null) {
        return parsed;
      }
    }
  }

  return null;
};

const parseDateInput = (value) => {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  // 1. YYYY-MM-DD (or ISO prefix YYYY-MM-DDTHH:mm:ss)
  const isoMatch = raw.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidYmd(y, m, d)) return formatYmd(y, m, d);
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
  const dmyMatch = raw.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\b/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = normalizeYear(dmyMatch[3]);
    if (isValidYmd(y, m, d)) return formatYmd(y, m, d);
  }

  // 3. DD MMM YYYY or DD-MMM-YYYY (e.g., 13 Dec 2026)
  const dMonthY = raw.match(/\b(\d{1,2})[\s\-,]+([A-Za-z]{3,9})[\s\-,]+(\d{2,4})\b/);
  if (dMonthY) {
    const d = Number(dMonthY[1]);
    const m = MONTH_MAP[dMonthY[2].toLowerCase()];
    const y = normalizeYear(dMonthY[3]);
    if (m && isValidYmd(y, m, d)) return formatYmd(y, m, d);
  }

  // 4. MMM DD, YYYY (e.g., Dec 13, 2026)
  const monthDY = raw.match(/\b([A-Za-z]{3,9})[\s\-]+(\d{1,2})[,\s]+(\d{2,4})\b/);
  if (monthDY) {
    const m = MONTH_MAP[monthDY[1].toLowerCase()];
    const d = Number(monthDY[2]);
    const y = normalizeYear(monthDY[3]);
    if (m && isValidYmd(y, m, d)) return formatYmd(y, m, d);
  }

  return null;
};

const extractDateFromText = (text) => {
  const source = String(text || "");
  if (!source) return null;

  const patterns = [
    /\b(\d{4}[\/-]\d{1,2}[\/-]\d{1,2})\b/,
    /\b(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\b/,
    /\b(\d{1,2}[\s\-,]+[A-Za-z]{3,9}[\s\-,]+\d{2,4})\b/,
    /\b([A-Za-z]{3,9}[\s\-]+\d{1,2}[,\s]+\d{2,4})\b/,
  ];

  for (const rx of patterns) {
    const match = source.match(rx);
    if (match) {
      const parsed = parseDateInput(match[1]);
      if (parsed) return parsed;
    }
  }

  return null;
};

const extractOrderId = (text) => {
  const source = String(text || "");
  if (!source) return null;

  const patterns = [
    /\b(OD\d{8,24})\b/i, // Flipkart / Flipkart Minutes order ID
    /\b(\d{3}-\d{7}-\d{7})\b/, // Amazon order ID
    /(?:order\s*(?:id|no\.?|number|#)|ord\s*#?)\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-]{4,29})/i,
  ];

  for (const rx of patterns) {
    const match = source.match(rx);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return null;
};

const parseWithGemini = async (text, hintPlatform) => {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  const trimmed = String(text || "").trim().slice(0, 6000);
  if (trimmed.length < 5) return null;

  try {
    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      input:
        `Extract order expense details from this message/invoice text.${
          hintPlatform ? ` Platform hint: ${hintPlatform}.` : ""
        }\n\nText:\n${trimmed}`,
      system_instruction:
        "Extract structured e-commerce order details. Platform MUST be strictly one of: " +
        "Blinkit, Zepto, Flipkart, Flipkart Minutes, Amazon (or empty string if none match). " +
        "Return date in YYYY-MM-DD format if present, numeric total amount paid, orderId if present, and a short concise description.",
      store: false,
      generation_config: {
        thinking_level: "minimal",
        max_output_tokens: 180,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            platform: { type: "string" },
            amount: { type: "number" },
            date: { type: "string" },
            orderId: { type: "string" },
            description: { type: "string" },
          },
          required: ["platform", "amount"],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || "{}");
    return {
      platform: normalizePlatformName(parsed.platform),
      amount: parseAmountValue(parsed.amount),
      date: parseDateInput(parsed.date),
      orderId: parsed.orderId ? String(parsed.orderId).trim() : null,
      description: parsed.description ? String(parsed.description).trim() : null,
    };
  } catch {
    return null;
  }
};

const buildDescription = ({ platform, orderId, description, rawText }) => {
  const customDesc = String(description || "").trim();
  if (customDesc) return customDesc.slice(0, 250);

  if (orderId) {
    return `${platform} Order (${orderId})`.slice(0, 250);
  }

  const snippet = String(rawText || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  return snippet ? `${platform}: ${snippet}`.slice(0, 250) : `${platform} Order`;
};

const parseOrderPayload = async (payload, options = {}) => {
  const rawText = String(payload?.text || payload?.message || "").trim();
  const explicitPlatform = payload?.platform;
  const explicitAmount = payload?.amount;
  const explicitDate = payload?.date || payload?.orderDate || payload?.receivedAt;
  const explicitOrderId = payload?.orderId ? String(payload.orderId).trim() : null;

  let platform = extractPlatform(rawText, explicitPlatform);
  let amount = parseAmountValue(explicitAmount) ?? extractAmount(rawText);
  let date = parseDateInput(explicitDate) || extractDateFromText(rawText);
  let orderId = explicitOrderId || extractOrderId(rawText);
  let description = payload?.description ? String(payload.description).trim() : null;

  // Use Gemini fallback only if deterministic parsing missed required fields
  if ((!platform || amount === null || !date) && rawText && options.useAiFallback !== false) {
    const aiResult = await parseWithGemini(rawText, explicitPlatform);
    if (aiResult) {
      platform = platform || aiResult.platform;
      amount = amount ?? aiResult.amount;
      date = date || aiResult.date;
      orderId = orderId || aiResult.orderId;
      description = description || aiResult.description;
    }
  }

  // Live SMS/notifications frequently omit the date; default to today's IST date
  if (!date && options.defaultToToday !== false) {
    date = getTodayIstYmd();
  }

  if (!platform) {
    throw new Error(
      `Could not identify platform. Supported platforms: ${SUPPORTED_PLATFORMS.join(", ")}.`,
    );
  }

  if (amount === null) {
    throw new Error("Could not extract a valid positive order amount.");
  }

  if (!date) {
    throw new Error("Could not extract a valid order date (expected YYYY-MM-DD).");
  }

  const source = String(payload?.source || options.defaultSource || "webhook").trim();

  return {
    platform,
    amount,
    date,
    orderId: orderId || null,
    description: buildDescription({ platform, orderId, description, rawText }),
    source,
  };
};

const parseCsvOrders = (csvText) => {
  const lines = String(csvText || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one order row.");
  }

  const splitCsvLine = (line) => {
    const cells = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const rows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = splitCsvLine(lines[i]);
    const rowObj = {};
    headers.forEach((header, idx) => {
      rowObj[header] = values[idx] ?? "";
    });

    rows.push({
      platform: rowObj.platform || rowObj.category || rowObj.merchant || "",
      amount: rowObj.amount || rowObj.total || rowObj.price || "",
      date: rowObj.date || rowObj.orderdate || rowObj.order_date || "",
      orderId: rowObj.orderid || rowObj.order_id || rowObj.id || "",
      description: rowObj.description || rowObj.items || rowObj.title || "",
      text: rowObj.text || rowObj.message || "",
      source: "csv",
    });
  }

  return rows;
};

module.exports = {
  SUPPORTED_PLATFORMS,
  normalizePlatformName,
  parseDateInput,
  parseOrderPayload,
  parseCsvOrders,
};
