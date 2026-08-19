import { Router } from "express";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const router = Router();

/**
 * OpenRouter client — uses the OpenAI-compatible SDK pointed at
 * OpenRouter's base URL.  The API key is read from `OPENROUTER_API_KEY`
 * in the server `.env` file.
 */
const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY || "",
});

/**
 * POST /api/enhance
 *
 * Accepts the raw `finalPrompt` assembled by the workflow execution
 * engine and returns an enhanced, image-generation-ready prompt via
 * OpenRouter's free tier.
 *
 * Body: { finalPrompt: string }
 * Resp: { enhanced: string, model: string, usage: object }
 */
router.post("/", async (req, res) => {
  const { finalPrompt } = req.body;

  if (!finalPrompt || typeof finalPrompt !== "string") {
    return res.status(400).json({ error: "finalPrompt is required." });
  }

  if (!process.env.OPENROUTER_API_KEY) {
    return res.status(500).json({
      error:
        "OPENROUTER_API_KEY is not set. Add it to server/.env to enable prompt enhancement.",
    });
  }

  try {
    const messages = [
      {
        role: "system",
        content: `You are an expert prompt engineer specializing in AI image generation.
Your job is to take a structured workflow output (containing a title, tagline, image reference, color theme, CTA, hashtags, platform, etc.) and transform it into a single, highly detailed, vivid prompt optimized for AI image generation models like DALL·E, Midjourney, or Stable Diffusion.

Follow these rules:
1. Merge ALL the provided fields into ONE cohesive visual description.
2. Translate abstract concepts (e.g. "warm coral + cream") into concrete visual details (e.g. "soft coral (#FF6F61) background with cream (#FFFDD0) accents").
3. Include composition guidance: camera angle, lighting, layout, and mood.
4. Specify the platform dimensions/aspect ratio if a target platform is mentioned (e.g. Instagram → 1080×1080 square).
5. Incorporate the CTA text and hashtags as overlay text elements in the image description.
6. Use vivid, precise language — avoid vague words like "nice" or "good".
7. Keep the enhanced prompt to 1-3 paragraphs maximum.
8. Output ONLY the enhanced prompt — no explanations, no preamble, no markdown.
IMPORTANT NOTE : KEEP IN YOUR CONTEXT WHILE WRITING A PROMPT THAT IT"LL THE COMMERCIAL POST WITH HAVING THE TEXT INTO THE IMAGE! e.g All the services and etc should be in the image itself! so you can generate the proper image!`,
      },
      {
        role: "user",
        content: `Here is the raw workflow output to enhance:\n\n${finalPrompt}`,
      },
    ];

    const completion = await openrouter.chat.completions.create({
      model: "openrouter/auto",
      messages,
    });

    const enhanced =
      completion.choices?.[0]?.message?.content?.trim() ?? "(no response)";

    console.log("\n┌─────────────────────────────────────────────");
    console.log("│ 🔮 PROMPT ENHANCEMENT — OpenRouter");
    console.log("├─────────────────────────────────────────────");
    console.log("│ 📥 Raw prompt:");
    finalPrompt.split("\n").forEach((line) => {
      console.log(`│    ${line}`);
    });
    console.log("│");
    console.log("│ 📤 Enhanced prompt:");
    enhanced.split("\n").forEach((line) => {
      console.log(`│    ${line}`);
    });
    console.log("│");
    console.log(`│ 🤖 Model: ${completion.model ?? "openrouter/auto"}`);
    if (completion.usage) {
      console.log(
        `│ 📊 Tokens: ${completion.usage.prompt_tokens} in → ${completion.usage.completion_tokens} out`
      );
    }
    console.log("└─────────────────────────────────────────────\n");

    return res.json({
      enhanced,
      model: completion.model ?? "openrouter/auto",
      usage: completion.usage ?? null,
    });
  } catch (err) {
    console.error("[Enhance] OpenRouter error:", err.message ?? err);
    return res.status(502).json({
      error: "Failed to enhance prompt via OpenRouter.",
      detail: err.message ?? String(err),
    });
  }
});

export default router;
