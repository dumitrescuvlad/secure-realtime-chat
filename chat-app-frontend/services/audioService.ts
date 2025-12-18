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

const cloudinaryAudioClient = axios.create();

export const uploadAudioToCloudinary = async (
  file: any,
  folderName: string
): Promise<ResponseProps> => {
  try {
    if (!file) return { success: false, msg: "No audio file provided" };
    if (typeof file === "string") return { success: true, data: file };
    if (!file.uri) return { success: false, msg: "Invalid file" };

    // Size check
    try {
      const info = await FileSystem.getInfoAsync(file.uri);
      const MAX_SIZE = 10 * 1024 * 1024; // 10MB

      if (info.exists && !info.isDirectory) {
        const size = (info as any).size as number | undefined;
        if (size && size > MAX_SIZE) {
          return {
            success: false,
            msg: "Audio file too large. Maximum allowed size is 10MB.",
          };
        }
      }
    } catch (e) {
      console.log("Audio file size check failed, uploading anyway:", e);
    }

    if (file.mimeType && !file.mimeType.startsWith("audio/")) {
      return { success: false, msg: "Only audio files are allowed." };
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

    // 2) Upload to Cloudinary (audio is "video" resource type)
    const formData = new FormData();

    formData.append("file", {
      uri: file.uri,
      type: file.mimeType || "audio/m4a",
      name: file.fileName || file.uri.split("/").pop() || "audio.m4a",
    } as any);

    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);

    if (folder) formData.append("folder", folder);
    if (uploadPreset) formData.append("upload_preset", uploadPreset);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`;

    const response = await cloudinaryAudioClient.post(cloudinaryUrl, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return { success: true, data: response?.data?.secure_url };
  } catch (error: any) {
    console.log(
      "got error uploading audio file",
      error?.response?.data || error
    );
    return { success: false, msg: error.message || "Could not upload audio" };
  }
};
