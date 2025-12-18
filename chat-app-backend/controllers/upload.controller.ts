import { Request, Response } from "express";
import { cloudinaryConfig, createUploadSignature } from "../utils/cloudinary";

const ALLOWED_FOLDERS = new Set([
  "avatars",
  "message-attachments",
  "voice-messages",
  "images", // for general image uploads
  "audios", // for general audio uploads
]);

type Body = {
  folder?: string;
  resourceType?: "image" | "video";
};

export const getUploadSignature = (req: Request, res: Response): void => {
  try {
    const body = (req.body || {}) as Body;

    const folder = typeof body.folder === "string" ? body.folder.trim() : "";
    if (!folder || !ALLOWED_FOLDERS.has(folder)) {
      res.status(400).json({ success: false, message: "Invalid folder" });
      return;
    }

    const resourceType: "image" | "video" =
      body.resourceType === "video" ? "video" : "image";

    // Minimal params: folder + timestamp
    const extraParams: Record<string, string> = { folder };

    const { timestamp, signature } = createUploadSignature(extraParams);

    res.json({
      success: true,
      data: {
        cloudName: cloudinaryConfig.cloudName,
        apiKey: cloudinaryConfig.apiKey,
        timestamp,
        signature,
        folder,
        resourceType,
      },
    });
  } catch {
    console.error("Error generating Cloudinary signature");
    res.status(500).json({
      success: false,
      message: "Failed to generate upload signature",
    });
  }
};
