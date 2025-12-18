import { Request, Response } from "express";
import User from "../modals/User";
import bcrypt from "bcryptjs";
import { generateAccessToken } from "../utils/token";

export const registerUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { email, password, name, avatar } = req.body;

  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  try {
    let user = await User.findOne({ email: normalizedEmail });
    if (user) {
      res.status(400).json({ success: false, message: "User already exists" });
      return;
    }

    user = new User({
      email: normalizedEmail,
      password,
      name,
      avatar: avatar || "",
    });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    const refreshToken = user.createRefreshSession();
    await user.save();

    const accessToken = generateAccessToken(user);

    res.json({
      success: true,
      message: "User registered successfully",
      accessToken,
      refreshToken,
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(400).json({ success: false, message: "User already exists" });
      return;
    }

    console.error("registerUser failed");
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  try {
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      res.status(400).json({ success: false, message: "Invalid credentials" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(400).json({ success: false, message: "Invalid credentials" });
      return;
    }

    const refreshToken = user.createRefreshSession();
    await user.save();

    const accessToken = generateAccessToken(user);

    res.json({
      success: true,
      message: "User logged in successfully",
      accessToken,
      refreshToken,
    });
  } catch {
    console.error("loginUser failed");
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const refreshSession = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { refreshToken } = req.body;

  if (typeof refreshToken !== "string" || refreshToken.length < 20) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const user = await User.findByRefreshToken(refreshToken);
    if (!user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    if (user.isRefreshSessionExpired()) {
      user.revokeRefreshSession();
      await user.save();
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const nextRefreshToken = user.createRefreshSession();
    await user.save();

    const accessToken = generateAccessToken(user);

    res.json({
      success: true,
      accessToken,
      refreshToken: nextRefreshToken,
    });
  } catch {
    console.error("refreshSession failed");
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const logoutUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { refreshToken } = req.body;

  if (typeof refreshToken !== "string" || refreshToken.length < 20) {
    res.status(200).json({ success: true });
    return;
  }

  try {
    const user = await User.findByRefreshToken(refreshToken);
    if (user) {
      user.revokeRefreshSession();
      await user.save();
    }

    res.status(200).json({ success: true });
  } catch {
    console.error("logoutUser failed");
    res.status(200).json({ success: true });
  }
};
