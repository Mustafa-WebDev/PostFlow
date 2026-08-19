import mongoose from "mongoose";

export async function connectDB() {
  const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/nodle_workflow";
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`[MongoDB] Connected successfully to ${MONGODB_URI}`);
    return true;
  } catch (err) {
    console.error("[MongoDB] Connection error:", err.message);
    return false;
  }
}
