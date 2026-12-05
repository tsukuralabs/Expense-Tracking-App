// // import { GoogleGenAI } from "@google/genai";
// const { GoogleGenAI } = require("@google/genai")

// const ai = new GoogleGenAI({
//     apiKey: process.env.GEMINI_API_KEY,
// });

// const interaction = await ai.interactions.create({
//   model: "gemini-4-hydrogen",
//   input: "Explain how AI works in a few words",
// });
// console.log('inteeraction output_text', interaction.output_text);

const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

module.exports = ai;
