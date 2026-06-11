import type z from "zod";
import type {
  confirmEmailSchema,
  loginSchema,
  resendConfirmEmailSchema,
  resetForgetPasswordSchema,
  signupSchema,
  verifyOTPForgetPasswordSchema,
} from "./auth.validation.js";

export type SignupDto = z.infer<typeof signupSchema.body>;
export type LoginDto = z.infer<typeof loginSchema.body>;
export type ConfirmEmailDto = z.infer<typeof confirmEmailSchema.body>;
export type VerifyOTPForgetPasswordDto = z.infer<
  typeof verifyOTPForgetPasswordSchema.body
>;

export type ResetForgetPasswordDto = z.infer<
  typeof resetForgetPasswordSchema.body
>;
