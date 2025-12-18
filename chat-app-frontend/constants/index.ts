import { Platform } from "react-native";

const LOCAL_API_BASE =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:3000";

export const API_URL =
  Platform.OS === "android" ? "http://10.0.2.2:3000" : LOCAL_API_BASE;

// Public identifiers for Cloudinary
export const CLOUDINARY_CLOUD_NAME = "YOUR_CLOUD_NAME_HERE"; // YOUR_CLOUD_NAME_HERE"
export const CLOUDINARY_UPLOAD_PRESET = "YOUR_UNSIGNED_PRESET_HERE"; // "YOUR_UNSIGNED_PRESET_HERE";
