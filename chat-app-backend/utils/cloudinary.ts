import crypto from "crypto";

const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET || "";

if (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET || !CLOUDINARY_CLOUD_NAME) {
  throw new Error(
    "Cloudinary env vars missing (CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_CLOUD_NAME)"
  );
}

export const cloudinaryConfig = {
  apiKey: CLOUDINARY_API_KEY,
  apiSecret: CLOUDINARY_API_SECRET,
  cloudName: CLOUDINARY_CLOUD_NAME,
  uploadPreset: CLOUDINARY_UPLOAD_PRESET,
};

// Generates the signature for signed uploads
export function createUploadSignature(
  extraParams: Record<string, string> = {}
) {
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign: Record<string, string> = {
    timestamp: String(timestamp),
    ...extraParams,
  };

  Object.keys(paramsToSign).forEach((key) => {
    const value = paramsToSign[key];
    if (value === undefined || value === null || value === "") {
      delete paramsToSign[key];
    }
  });

  const paramString = Object.keys(paramsToSign)
    .sort()
    .map((key) => `${key}=${paramsToSign[key]}`)
    .join("&");

  const signature = crypto
    .createHash("sha1")
    .update(paramString + CLOUDINARY_API_SECRET)
    .digest("hex");

  return { timestamp, signature, paramsToSign };
}
