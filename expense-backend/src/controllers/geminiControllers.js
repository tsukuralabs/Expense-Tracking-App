const {
  generateInteraction,
  suggestExpenseCategory,
} = require("../services/geminiService");

const askGemini = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const reply = await generateInteraction(prompt);

    console.log('gemini reply:', reply);

    res.status(200).json({ 
        success: true,
        message: reply 
    });

  } catch (error) {
    return res.status(500).json({
        success: false,
        message: 'Failed to generate an response from Gemini',
        error: error.message,
    });
  }
};

const suggestCategory = async (req, res) => {
  try {
    const description = String(req.body?.description || "").trim();

    if (!description) {
      return res.status(400).json({
        success: false,
        message: "Description is required",
      });
    }

    const category = await suggestExpenseCategory(description);

    return res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to suggest expense category",
      error: error.message,
    });
  }
};

module.exports = { askGemini, suggestCategory };
