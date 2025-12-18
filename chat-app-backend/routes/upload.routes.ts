import { Router } from "express";
import { getUploadSignature } from "../controllers/upload.controller";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

router.post("/signature", requireAuth, getUploadSignature);

export default router;
