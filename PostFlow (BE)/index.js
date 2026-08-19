import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import workflowRoutes from "./routes/workflows.js";
import enhanceRoutes from "./routes/enhance.js";
import generateImageRoutes from "./routes/generateImage.js";
import uploadImageRoutes from "./routes/uploadImage.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
// app.use(express.json({ limit: "10mb" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
// Connect Database
connectDB();

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    dbConnected: mongoose.connection.readyState === 1,
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/workflows", workflowRoutes);
app.use("/api/enhance", enhanceRoutes);
app.use("/api/generate-image", generateImageRoutes);
app.use("/api/upload-image", uploadImageRoutes);

app.listen(PORT, () => {
  console.log(`[Express] Server running on http://localhost:${process.env.PORT}`);
});
