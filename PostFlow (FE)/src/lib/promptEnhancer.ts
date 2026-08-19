/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  promptEnhancer.ts — OpenRouter Prompt Enhancement          ║
 * ╠══════════════════════════════════════════════════════════════╣
 * ║                                                              ║
 * ║  PURPOSE                                                     ║
 * ║  After the workflow execution engine assembles the raw       ║
 * ║  `finalPrompt` (title + tagline + image ref + colors + …),   ║
 * ║  this module sends it to OpenRouter for AI-powered           ║
 * ║  enhancement, transforming it into a vivid, detailed,        ║
 * ║  image-generation-ready prompt.                              ║
 * ║                                                              ║
 * ║  HOW IT WORKS                                                ║
 * ║  1. Takes the raw `finalPrompt` string.                      ║
 * ║  2. POSTs it to the `/api/enhance` server route.             ║
 * ║  3. The server calls OpenRouter (openrouter/auto) with a     ║
 * ║     specialized system prompt for image-gen optimization.    ║
 * ║  4. Returns the enhanced prompt + metadata.                  ║
 * ║  5. Logs everything to the browser console for debugging.    ║
 * ║                                                              ║
 * ║  USAGE                                                       ║
 * ║  import { enhancePrompt } from "./promptEnhancer";           ║
 * ║  const result = await enhancePrompt(rawPrompt);              ║
 * ║  // result.enhanced → the image-gen-ready prompt             ║
 * ║                                                              ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

import { getToken } from "./authStorage";

/* ─── Types ─────────────────────────────────────────────────── */

export interface EnhanceResult {
  /** The AI-enhanced, image-generation-ready prompt */
  enhanced: string;
  /** Which model OpenRouter actually used */
  model: string;
  /** Token usage stats (null if unavailable) */
  usage: { prompt_tokens: number; completion_tokens: number } | null;
}

export interface EnhanceError {
  error: string;
  detail?: string;
}

/* ─── Core Function ─────────────────────────────────────────── */

/**
 * Sends the raw workflow `finalPrompt` to OpenRouter (via our
 * server-side proxy) for AI enhancement. Returns the enhanced
 * prompt ready for image generation models.
 *
 * @param finalPrompt — The assembled prompt from `runExecutionPlan()`
 * @returns Enhanced prompt result, or throws on failure
 */
export async function enhancePrompt(
  finalPrompt: string
): Promise<EnhanceResult> {
  console.log(
    "%c[PromptEnhancer] 🚀 Sending prompt to OpenRouter for enhancement…",
    "color:#A78BFA;font-weight:bold"
  );
  console.log(
    "%c[PromptEnhancer] 📥 Raw prompt:",
    "color:#6B7280;font-style:italic"
  );
  console.log(finalPrompt);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch("/api/enhance", {
    method: "POST",
    headers,
    body: JSON.stringify({ finalPrompt }),
  });

  const data = await res.json();

  if (!res.ok) {
    const err = data as EnhanceError;
    console.error(
      "%c[PromptEnhancer] ❌ Enhancement failed:",
      "color:#EF4444;font-weight:bold",
      err.error,
      err.detail ?? ""
    );
    throw new Error(err.error || "Prompt enhancement failed");
  }

  const result = data as EnhanceResult;

  /* ─── Console Output ────────────────────────────────────── */

  console.log(
    "\n%c╔══════════════════════════════════════════════════════════╗",
    "color:#5EEAD4"
  );
  console.log(
    "%c║  🔮 ENHANCED PROMPT (via OpenRouter)                     ║",
    "color:#5EEAD4;font-weight:bold"
  );
  console.log(
    "%c╠══════════════════════════════════════════════════════════╣",
    "color:#5EEAD4"
  );
  console.log(
    "%c║                                                          ║",
    "color:#5EEAD4"
  );
  console.log(
    `%c  ${result.enhanced}`,
    "color:#F0FDF4;font-size:13px;line-height:1.6"
  );
  console.log(
    "%c║                                                          ║",
    "color:#5EEAD4"
  );
  console.log(
    "%c╠══════════════════════════════════════════════════════════╣",
    "color:#5EEAD4"
  );
  console.log(
    `%c  🤖 Model: ${result.model}`,
    "color:#A78BFA"
  );
  if (result.usage) {
    console.log(
      `%c  📊 Tokens: ${result.usage.prompt_tokens} prompt → ${result.usage.completion_tokens} completion`,
      "color:#FBBF24"
    );
  }
  console.log(
    "%c╚══════════════════════════════════════════════════════════╝\n",
    "color:#5EEAD4"
  );

  return result;
}
