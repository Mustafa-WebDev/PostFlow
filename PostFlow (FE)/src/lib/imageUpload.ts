import { getToken } from "./authStorage";

export interface UploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  error?: string;
}

export async function uploadImageToCloudinary(file: File): Promise<UploadResult> {
  try {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("fileName", file.name);

    const headers: Record<string, string> = {};
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch("/api/upload-image", {
      method: "POST",
      headers,
      body: formData,
    });

    const text = await res.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error("[Cloudinary Upload] Failed to parse JSON response from upload-image API", parseError);
      console.error("[Cloudinary Upload] Raw response text:", text);
      return { success: false, error: `Invalid JSON response from server: ${text.slice(0, 200)}` };
    }

    console.log("[Cloudinary Upload] Response from upload-image API:", data);
    if (!res.ok) {
      return { success: false, error: data.error || data.detail || `Upload failed (HTTP ${res.status})` };
    }
    return { success: true, url: data.url, publicId: data.publicId };
  } catch (error: any) {
    return { success: false, error: error?.message || "Network error while uploading image" };
  }
}
