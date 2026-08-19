import { Router } from "express";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

const router = Router();

// =====================================================
// CLOUDINARY CONFIG
// =====================================================

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// =====================================================
// CLOUDFLARE WORKER
// =====================================================

const WORKER_URL =
  process.env.CLOUDFLARE_WORKER_URL ||
  "https://post-creation.ahmed0022456.workers.dev/generate";

// =====================================================
// POST /api/generate-image
// =====================================================

router.post("/", async (req, res) => {
  try {
    // ===================================================
    // REQUEST BODY
    // ===================================================

    const {
      prompt,
      model = "dev",
      referenceImage,
      image,
      width = 1024,
      height = 1024,
      steps,
      guidance,
      seed,
    } = req.body;

    // ===================================================
    // VALIDATE PROMPT
    // ===================================================

    if (
      typeof prompt !== "string" ||
      !prompt.trim()
    ) {
      return res.status(400).json({
        success: false,
        error: "prompt is required.",
      });
    }

    if (prompt.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: "Prompt is too short.",
      });
    }

    // ===================================================
    // CLOUDFLARE API KEY
    // ===================================================

    const cloudflareApiKey =
      process.env.CLOUDFLARE_API_KEY;

    if (!cloudflareApiKey) {
      console.error(
        "[GenerateImage] CLOUDFLARE_API_KEY missing"
      );

      return res.status(500).json({
        success: false,
        error:
          "CLOUDFLARE_API_KEY is not configured.",
      });
    }

    // ===================================================
    // REFERENCE IMAGE
    // ===================================================

    const refImage =
      referenceImage ||
      image ||
      null;

    console.log(
      `[GenerateImage] Model: ${model}`
    );

    console.log(
      `[GenerateImage] Reference image: ${!!refImage}`
    );

    // ===================================================
    // PAYLOAD FOR CLOUDFLARE WORKER
    // ===================================================

    const payload = {
      prompt: prompt.trim(),

      model,

      width: Number(width),
      height: Number(height),

      ...(refImage
        ? {
          referenceImage: refImage,
        }
        : {}),

      ...(steps !== undefined
        ? {
          steps: Number(steps),
        }
        : {}),

      ...(guidance !== undefined
        ? {
          guidance: Number(guidance),
        }
        : {}),

      ...(seed !== undefined
        ? {
          seed: Number(seed),
        }
        : {}),
    };

    console.log(
      "[GenerateImage] Sending request to Cloudflare..."
    );

    // ===================================================
    // CALL CLOUDFLARE WORKER
    // ===================================================

    const response = await fetch(
      WORKER_URL,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",

          Authorization:
            `Bearer ${cloudflareApiKey}`,
        },

        body: JSON.stringify(payload),
      }
    );

    // ===================================================
    // HANDLE CLOUDFLARE ERROR
    // ===================================================

    if (!response.ok) {
      const errorText =
        await response.text();

      console.error(
        `[GenerateImage] Cloudflare ${response.status}:`,
        errorText
      );

      return res.status(response.status).json({
        success: false,

        error:
          "Cloudflare image generation failed.",

        detail: errorText,
      });
    }

    // ===================================================
    // RECEIVE IMAGE BYTES
    // ===================================================

    const arrayBuffer =
      await response.arrayBuffer();

    const buffer =
      Buffer.from(arrayBuffer);

    if (!buffer.length) {
      return res.status(502).json({
        success: false,
        error:
          "Cloudflare returned an empty image.",
      });
    }

    // ===================================================
    // CONTENT TYPE
    // ===================================================

    const contentType =
      response.headers.get(
        "content-type"
      ) || "image/jpeg";

    console.log(
      `[GenerateImage] Image received: ${buffer.length} bytes`
    );

    console.log(
      `[GenerateImage] Content-Type: ${contentType}`
    );

    // ===================================================
    // UPLOAD TO CLOUDINARY
    // ===================================================

    let cloudinaryUrl = null;
    let uploadResult = null;

    const hasCloudinaryConfig =
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET;

    if (hasCloudinaryConfig) {
      try {
        console.log(
          "[GenerateImage] Uploading to Cloudinary..."
        );

        const base64 =
          buffer.toString("base64");

        const dataUri =
          `data:${contentType};base64,${base64}`;

        uploadResult =
          await cloudinary.uploader.upload(
            dataUri,
            {
              folder:
                "nodle_workflows/generated",

              resource_type:
                "image",

              use_filename: true,

              unique_filename: true,

              overwrite: false,
            }
          );

        cloudinaryUrl =
          uploadResult.secure_url;

        console.log(
          "[GenerateImage] Cloudinary upload successful."
        );

        console.log(
          `[GenerateImage] URL: ${cloudinaryUrl}`
        );
      } catch (cloudinaryError) {
        console.error(
          "[GenerateImage] Cloudinary upload failed:",
          cloudinaryError
        );

        // We don't fail the entire generation.
        // The image was successfully generated.
      }
    } else {
      console.warn(
        "[GenerateImage] Cloudinary configuration missing."
      );
    }

    // ===================================================
    // FALLBACK DATA URL
    // ===================================================

    const base64 =
      buffer.toString("base64");

    const dataUrl =
      `data:${contentType};base64,${base64}`;

    // ===================================================
    // FINAL IMAGE URL
    // ===================================================

    const imageUrl =
      cloudinaryUrl || dataUrl;

    // ===================================================
    // RESPONSE
    // ===================================================

    return res.status(200).json({
      success: true,

      imageUrl,

      // Useful for MongoDB
      permanentUrl:
        cloudinaryUrl || null,

      mimeType:
        contentType,

      size:
        buffer.length,

      model:
        response.headers.get(
          "X-Model"
        ) || model,

      cloudflareModel:
        response.headers.get(
          "X-Cloudflare-Model"
        ) || null,

      cloudinary:
        uploadResult || null,
    });
  } catch (error) {
    console.error(
      "[GenerateImage] Backend error:",
      error
    );

    return res.status(502).json({
      success: false,

      error:
        "Failed to reach image generation service.",

      detail:
        error instanceof Error
          ? error.message
          : String(error),
    });
  }
});

export default router;