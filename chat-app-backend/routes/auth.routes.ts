import { Router } from "express";
import { body } from "express-validator";
import {
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
} from "../controllers/auth.controller";
import { validateRequest } from "../middleware/validateRequest";

const router = Router();

// POST /auth/register
router.post(
  "/register",
  [
    body("email").isEmail().withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
    body("name")
      .isLength({ min: 1, max: 50 })
      .withMessage("Name is required and must be at most 50 characters"),
    body("avatar")
      .optional()
      .isURL({ protocols: ["http", "https"], require_protocol: true })
      .withMessage("Avatar must be a valid URL starting with http or https"),
  ],
  validateRequest,
  registerUser
);

// POST /auth/login
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validateRequest,
  loginUser
);

// POST /auth/refresh
router.post(
  "/refresh",
  [
    body("refreshToken")
      .isString()
      .isLength({ min: 20 })
      .withMessage("refreshToken is required"),
  ],
  validateRequest,
  refreshSession
);

// POST /auth/logout
router.post(
  "/logout",
  [
    body("refreshToken")
      .optional()
      .isString()
      .isLength({ min: 20 })
      .withMessage("refreshToken must be a valid string"),
  ],
  validateRequest,
  logoutUser
);

export default router;
