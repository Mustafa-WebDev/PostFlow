/**
 * imageGenerator.ts
 *
 * Purpose:
 * Sends the final enhanced image-generation prompt to the backend.
 *
 * Flow:
 *
 * workflow execution
 *       ↓
 * finalPrompt
 *       ↓
 * promptEnhancer.ts
 *       ↓
 * enhanced prompt
 *       ↓
 * imageGenerator.ts
 *       ↓
 * POST /api/generate-image
 *       ↓
 * Express backend
 *       ↓
 * Cloudflare Workers AI / Flux 2
 *       ↓
 * image bytes
 *       ↓
 * Cloudinary
 *       ↓
 * permanent image URL
 */

import { getToken } from "./authStorage";

/* ============================================================
   TYPES
   ============================================================ */

export interface ImageGenResult {
  imageUrl: string;

  status: "success" | "error";

  /**
   * Cloudinary URL when the backend successfully uploads
   * the generated image.
   */
  cloudinaryUrl?: string;

  /**
   * MIME type returned by the backend.
   */
  mimeType?: string;

  /**
   * Size of generated image in bytes.
   */
  size?: number;

  /**
   * Model used by Cloudflare.
   */
  model?: string;

  /**
   * Error information.
   */
  errorDetails?: string;
}

interface GenerateImageResponse {
  success: boolean;

  imageUrl?: string;

  cloudinaryUrl?: string;

  mimeType?: string;

  size?: number;

  model?: string;

  error?: string;

  detail?: string;

  message?: string;
}

/* ============================================================
   CONFIG
   ============================================================ */

const API_ENDPOINT = "/api/generate-image";

/**
 * Default model.
 *
 * Your backend/Worker can still override this if you want
 * model selection from the frontend later.
 */
const DEFAULT_MODEL = "dev";

/* ============================================================
   MAIN IMAGE GENERATOR
   ============================================================ */

/**
 * Generate an image from an already-enhanced prompt.
 *
 * IMPORTANT:
 *
 * This function expects the prompt to already have gone through
 * promptEnhancer.ts.
 *
 * Example:
 *
 * const enhanced = await enhancePrompt(finalPrompt);
 *
 * const result = await generateImageFromPrompt(
 *   enhanced.enhanced,
 *   referenceImage
 * );
 */
export async function generateImageFromPrompt(
  prompt: string,
  referenceImage?: string,
  model: string = DEFAULT_MODEL
): Promise<ImageGenResult> {
  console.log(
    "%c[ImageGenerator] 🎨 Starting image generation...",
    "color:#EC4899;font-weight:bold"
  );

  /* ==========================================================
     VALIDATE PROMPT
     ========================================================== */

  if (!prompt || typeof prompt !== "string") {
    return {
      imageUrl: "",
      status: "error",
      errorDetails: "Image generation prompt is required.",
    };
  }

  const trimmedPrompt = prompt.trim();

  if (!trimmedPrompt) {
    return {
      imageUrl: "",
      status: "error",
      errorDetails: "Image generation prompt is empty.",
    };
  }

  /* ==========================================================
     LOG PROMPT
     ========================================================== */

  console.log(
    "%c[ImageGenerator] 📝 Prompt:",
    "color:#F472B6;font-style:italic"
  );

  console.log(trimmedPrompt);

  /* ==========================================================
     REFERENCE IMAGE
     ========================================================== */

  if (referenceImage) {
    console.log(
      "%c[ImageGenerator] 🖼️ Reference image attached",
      "color:#34D399;font-weight:bold"
    );
  } else {
    console.log(
      "%c[ImageGenerator] 🖼️ No reference image",
      "color:#9CA3AF"
    );
  }

  /* ==========================================================
     HEADERS
     ========================================================== */

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const token = getToken();

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  /* ==========================================================
     REQUEST PAYLOAD
     ========================================================== */

  /**
   * IMPORTANT:
   *
   * Do NOT send the original raw finalPrompt here.
   *
   * This should be the output of:
   *
   * enhancePrompt(finalPrompt)
   */
  const payload = {
    prompt: trimmedPrompt,

    model,

    ...(referenceImage
      ? {
        referenceImage,
      }
      : {}),
  };

  console.log(
    "%c[ImageGenerator] 🚀 Sending request to backend...",
    "color:#60A5FA;font-weight:bold"
  );

  console.log(
    "[ImageGenerator] Model:",
    model
  );

  console.log(
    "[ImageGenerator] Reference image:",
    Boolean(referenceImage)
  );

  /* ==========================================================
     API REQUEST
     ========================================================== */

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",

      headers,

      body: JSON.stringify(payload),
    });

    /* ========================================================
       READ RESPONSE
       ======================================================== */

    let data: GenerateImageResponse;

    try {
      data =
        (await response.json()) as GenerateImageResponse;
    } catch {
      console.error(
        "[ImageGenerator] ❌ Backend returned invalid JSON."
      );

      return {
        imageUrl: "",
        status: "error",
        errorDetails:
          "Backend returned an invalid response.",
      };
    }

    /* ========================================================
       HANDLE API ERROR
       ======================================================== */

    if (!response.ok || !data.success) {
      const errorMessage =
        data.error ||
        data.detail ||
        data.message ||
        `Image generation failed with HTTP ${response.status}`;

      console.error(
        `%c[ImageGenerator] ❌ API error (${response.status}):`,
        "color:#EF4444;font-weight:bold",
        data
      );

      return {
        imageUrl: "",
        status: "error",
        errorDetails: errorMessage,
      };
    }

    /* ========================================================
       EXTRACT IMAGE URL
       ======================================================== */

    /**
     * Your Express backend should return:
     *
     * {
     *   success: true,
     *   imageUrl: "https://res.cloudinary.com/...",
     *   mimeType: "image/jpeg",
     *   size: 719207,
     *   model: "dev"
     * }
     */

    const imageUrl =
      data.cloudinaryUrl ||
      data.imageUrl;

    if (
      !imageUrl ||
      typeof imageUrl !== "string"
    ) {
      console.error(
        "[ImageGenerator] ❌ No image URL returned."
      );

      return {
        imageUrl: "",
        status: "error",
        errorDetails:
          "Image generation succeeded, but no image URL was returned.",
      };
    }

    /* ========================================================
       SUCCESS
       ======================================================== */

    console.log(
      "%c[ImageGenerator] ✅ Image generated successfully!",
      "color:#10B981;font-weight:bold"
    );

    console.log(
      "[ImageGenerator] Image URL:",
      imageUrl
    );

    console.log(
      "[ImageGenerator] Model:",
      data.model || model
    );

    console.log(
      "[ImageGenerator] Size:",
      data.size ?? "unknown"
    );

    /* ========================================================
       RETURN
       ======================================================== */

    return {
      imageUrl,

      status: "success",

      cloudinaryUrl:
        data.cloudinaryUrl ||
        data.imageUrl,

      mimeType: data.mimeType,

      size: data.size,

      model:
        data.model ||
        model,
    };
  } catch (error) {
    /* ========================================================
       NETWORK ERROR
       ======================================================== */

    console.error(
      "%c[ImageGenerator] ❌ Network error:",
      "color:#EF4444;font-weight:bold",
      error
    );

    return {
      imageUrl: "",

      status: "error",

      errorDetails:
        error instanceof Error
          ? error.message
          : "Failed to reach image generation backend.",
    };
  }
}

/* ============================================================
   CONVENIENCE FUNCTION
   ============================================================ */

/**
 * This is useful if you want to directly connect your
 * promptEnhancer → imageGenerator pipeline.
 *
 * Example:
 *
 * const result = await generateEnhancedImage(
 *   finalPrompt,
 *   referenceImage
 * );
 */
export async function generateEnhancedImage(
  enhancedPrompt: string,
  referenceImage?: string,
  model: string = DEFAULT_MODEL
): Promise<ImageGenResult> {
  return generateImageFromPrompt(
    enhancedPrompt,
    referenceImage,
    model
  );
}