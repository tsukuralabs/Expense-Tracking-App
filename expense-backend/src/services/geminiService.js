const ai = require("../config/gemini");

const generateInteraction = async (prompt) => {
  const interaction = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input: prompt,
  });

  console.log('interaction output text:', interaction.output_text);
  return interaction.output_text;
};

module.exports = { generateInteraction };
