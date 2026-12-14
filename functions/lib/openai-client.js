"use strict";
const { requireLab } = require("./school-privacy");
const OpenAI = require("openai");
let client;
function getOpenAI() {
  requireLab();
  if (!client) {
    if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY fehlt.");
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}
module.exports = { getOpenAI };