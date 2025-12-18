import { API_URL } from "@/constants";
import axios from "axios";

export const login = async (
  email: string,
  password: string
): Promise<{ accessToken: string; refreshToken: string }> => {
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password,
    });
    return response.data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message || "An error occurred during login.";
    throw new Error(msg);
  }
};

export const register = async (
  email: string,
  password: string,
  name: string,
  avatar?: string | null
): Promise<{ accessToken: string; refreshToken: string }> => {
  try {
    const response = await axios.post(`${API_URL}/auth/register`, {
      email,
      password,
      name,
      avatar,
    });
    return response.data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      "An error occurred during registration.";
    throw new Error(msg);
  }
};

export const logout = async (refreshToken: string): Promise<void> => {
  try {
    await axios.post(`${API_URL}/auth/logout`, { refreshToken });
  } catch {}
};
