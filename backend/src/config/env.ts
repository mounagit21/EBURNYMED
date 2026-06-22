import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const JWT_SECRET =
  process.env.JWT_SECRET || "eburny_med_secret_key_2024_secure";

export const PORT = Number(process.env.PORT) || 3000;

export const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
