import { Router } from "express";
import multer from "multer";
import { Readable } from "stream";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import { protect } from "../middleware/auth.js";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
const router = Router();
router.use(protect);

router.post("/", upload.single("image"), async (req, res) => {
  const file = req.file;
  const { fileName } = req.body;
  console.log("[UploadImage] Incoming request to /api/upload-image", {
    fileName,
    hasFile: !!file,
    authHeader: !!req.headers.authorization,
  });

  if (!file) {
    return res.status(400).json({ success: false, error: "Image file is required." });
  }

  try {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "nodle_workflows/uploads",
        use_filename: true,
        unique_filename: false,
        overwrite: false,
        resource_type: "image",
        public_id: fileName ? fileName.replace(/\.[^.]+$/, "") : undefined,
        tags: ["nodle-workflow", "user-upload"],
      },
      (error, result) => {
        if (error) {
          console.error("[UploadImage] Cloudinary upload failed:", error);
          return res.status(500).json({
            success: false,
            error: "Failed to upload image to Cloudinary.",
            detail: error.message || String(error),
          });
        }

        console.log("[UploadImage] Cloudinary upload succeeded:", {
          publicId: result?.public_id,
          secureUrl: result?.secure_url,
          bytes: result?.bytes,
          format: result?.format,
          folder: result?.folder,
        });

        return res.json({
          success: true,
          url: result?.secure_url,
          publicId: result?.public_id,
          raw: result,
        });
      }
    );

    const bufferStream = new Readable();
    bufferStream.push(file.buffer);
    bufferStream.push(null);
    bufferStream.pipe(stream);
  } catch (error) {
    console.error("[UploadImage] Unexpected error uploading file:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to upload image to Cloudinary.",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;
