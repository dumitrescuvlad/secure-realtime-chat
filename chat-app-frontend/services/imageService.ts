import { API_URL } from "@/constants";
import { ResponseProps } from "@/types";
import axios from "axios";
import * as FileSystem from "expo-file-system/legacy";

type SignatureResponse = {
  success: boolean;
  data: {
    cloudName: string;
    apiKey: string;
    uploadPreset?: string;
    timestamp: number;
    signature: string;
    folder?: string;
  };
};

const cloudinaryClient = axios.create();

export const uploadFileToCloudinary = async (
  file: any,
  folderName: string
): Promise<ResponseProps> => {
  try {
    if (!file) return { success: true, data: null };
    if (typeof file === "string") return { success: true, data: file };
    if (!file.uri) return { success: false, msg: "Invalid file" };

    // File size check
    try {
      const info = await FileSystem.getInfoAsync(file.uri);
      const MAX_SIZE = 5 * 1024 * 1024; // 5MB

      if (info.exists && !info.isDirectory) {
        const size = (info as any).size as number | undefined;
        if (size && size > MAX_SIZE) {
          return {
            success: false,
            msg: "Image too large. Maximum allowed size is 5MB.",
          };
        }
      }
    } catch (e) {
      console.log("File size check failed, uploading anyway:", e);
    }

    // Only images
    if (file.mimeType && !file.mimeType.startsWith("image/")) {
      return { success: false, msg: "Only images are allowed." };
    }

    // 1) Ask backend for signed params
    const sigRes = await axios.post<SignatureResponse>(
      `${API_URL}/uploads/signature`,
      { folder: folderName }
    );

    if (!sigRes.data?.success) {
      return { success: false, msg: "Could not get upload signature" };
    }

    const { cloudName, apiKey, timestamp, signature, uploadPreset, folder } =
      sigRes.data.data;

    // 2) Upload to Cloudinary with signature
    const formData = new FormData();

    formData.append("file", {
      uri: file.uri,
      type: file.mimeType || "image/jpeg",
      name: file.fileName || file.uri.split("/").pop() || "file.jpg",
    } as any);

    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);

    if (folder) formData.append("folder", folder);

    // Include upload_preset only if you configured it as SIGNED on Cloudinary
    if (uploadPreset) formData.append("upload_preset", uploadPreset);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    const response = await cloudinaryClient.post(cloudinaryUrl, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return { success: true, data: response?.data?.secure_url };
  } catch (error: any) {
    console.log("got error uploading file", error?.response?.data || error);
    return { success: false, msg: error.message || "Could not upload file" };
  }
};

export const getAvatarPath = (file: any, isGroupd = false) => {
  if (file && typeof file == "string") return file;
  if (file && typeof file == "object") return file.uri;
  if (isGroupd) return require("@/assets/images/defaultGroupAvatar.png");
  return require("@/assets/images/defaultAvatar.png");
};
