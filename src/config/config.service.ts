import dotenv from "dotenv";
import path from "path";

export const NODE_ENV = process.env.NODE_ENV;

// const envPath = {
//   dev: path.resolve("./config/.env.dev"),
//   prod: path.resolve("./config/.end.prod"),
// };

dotenv.config({ path: path.resolve("./.env.dev") });

export const PORT = process.env.PORT || 3000;
export const DB_URL = process.env.DB_URL || "";
export const SALT_ROUND = parseInt(process.env.SALT_ROUND as string) || 10;
export const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY as string;
export const TOKEN_SIGNATURE_USER = process.env.TOKEN_SIGNATURE_USER as string;
export const TOKEN_SIGNATURE_ADMIN = process.env
  .TOKEN_SIGNATURE_ADMIN as string;
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID as string;
export const MAIL_USER = process.env.MAIL_USER as string;
export const MAIL_PASS = process.env.MAIL_PASS as string;
export const REDIS_URL = process.env.REDIS_URL as string;
export const TOKEN_SIGNATURE_USER_REFRESH = process.env
  .TOKEN_SIGNATURE_USER_REFRESH as string;
export const TOKEN_SIGNATURE_ADMIN_REFRESH = process.env
  .TOKEN_SIGNATURE_ADMIN_REFRESH as string;
export const REGION = process.env.REGION as string;
export const ACCESS_KEY_ID = process.env.ACCESS_KEY_ID as string;
export const SECRET_ACCESS_KEY = process.env.SECRET_ACCESS_KEY as string;
export const BUCKET_NAME = process.env.BUCKET_NAME as string;
export const APPLICATION_NAME = process.env.APPLICATION_NAME as string;
export const FIREBASE_SERVICE_ACCOUNT_PATH = process.env
  .FIREBASE_SERVICE_ACCOUNT_PATH as string;
