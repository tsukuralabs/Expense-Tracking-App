const ai = require("../config/gemini");

const CATEGORY_SYSTEM_INSTRUCTION =
  "Generate a concise, meaningful expense category name (1 to 2 words, Title Case) based on the expense description. " +
  "Examples: 'Lunch at Domino's' -> 'Food', 'go for the gokarting' -> 'Go-Karting', 'Petrol pump' -> 'Fuel', " +
  "'IMAX tickets' -> 'Movie', 'Monthly power bill' -> 'Electricity', 'Supermarket groceries' -> 'Groceries', " +
  "'Uber to airport' -> 'Travel', 'Dentist visit' -> 'Healthcare'. " +
  "Create a specific fitting category name rather than returning 'Other', unless the description has no clear meaning.";

const generateInteraction = async (prompt) => {
  const interaction = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input: prompt,
  });

  console.log('interaction output text:', interaction.output_text);
  return interaction.output_text;
};

const normalizeCategoryName = (value) => {
  const cleaned = String(value || "")
    .replace(/[\r\n"']+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "Other";
  return cleaned.slice(0, 40);
};

const suggestExpenseCategory = async (description) => {
  const trimmed = String(description || "").trim();
  if (trimmed.length < 2) {
    return "Other";
  }

  const interaction = await ai.interactions.create({
    model: "gemini-3.5-flash-lite",
    input: `Expense description: "${trimmed}"`,
    system_instruction: CATEGORY_SYSTEM_INSTRUCTION,
    store: false,
    generation_config: {
      thinking_level: "minimal",
      max_output_tokens: 30,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description:
              "A concise 1-2 word expense category name in Title Case, e.g. Food, Fuel, Go-Karting, Groceries",
          },
        },
        required: ["category"],
      },
    },
  });

  const rawText = interaction.output_text || "";
  try {
    const parsed = JSON.parse(rawText);
    return normalizeCategoryName(parsed?.category);
  } catch {
    return normalizeCategoryName(rawText);
  }
};

module.exports = { generateInteraction, suggestExpenseCategory };
