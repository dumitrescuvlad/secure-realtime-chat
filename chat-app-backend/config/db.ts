import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("MONGO_URI is not defined in environment variables");
    throw new Error("MONGO_URI is required");
  }

  const isProd = process.env.NODE_ENV === "production";

  try {
    await mongoose.connect(uri, {
      // In dev: create indexes automatically (helps with unique email, etc.)
      // In prod: you usually manage indexes separately
      autoIndex: !isProd,

      serverSelectionTimeoutMS: 5000,
    });

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("Error connecting to the database:", error);
    throw error;
  }
};

export default connectDB;
