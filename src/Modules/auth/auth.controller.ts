import express from "express";
import AuthService from "./auth.service.js";
import successResponse from "../../common/response/success.response.js";
import * as authValidation from "./auth.validation.js";
import { validation } from "../../MIddlewares/validation.middleware.js";

const authController = express.Router();

authController.get("/", (req, res) => {
  return successResponse({ res, msg: "Auth page" });
});

authController.post(
  "/signup",
  validation(authValidation.signupSchema),
  async (req, res) => {
    const result = await AuthService.signup(req.body);
    return successResponse<any>({ res, msg: "Check Your Inbox", data: result });
  },
);

authController.post(
  "/login",
  validation(authValidation.loginSchema),
  async (req, res) => {
    const result = await AuthService.login(req.body);
    return successResponse<{ access_token: string; refresh_token: string }>({
      res,
      data: result,
    });
  },
);

authController.post(
  "/confirm-email",
  validation(authValidation.confirmEmailSchema),
  async (req, res) => {
    await AuthService.confirmEmail(req.body);
    return successResponse({
      res,
      msg: "email confirmed",
    });
  },
);

authController.post(
  "/resend-confirm-email-otp",
  validation(authValidation.resendConfirmEmailSchema),
  async (req, res) => {
    await AuthService.resendConfirmEmailOTP(req.body.email);
    return successResponse({
      res,
      msg: "Check Your Inbox",
    });
  },
);

authController.post(
  "/send-forget-password-otp",
  validation(authValidation.sendForgetPasswordSchema),
  async (req, res) => {
    await AuthService.forgetPasswordOTP(req.body.email);
    return successResponse({
      res,
      msg: "Check Your Inbox",
    });
  },
);

authController.post(
  "/resend-forget-password-otp",
  validation(authValidation.reSendForgetPasswordSchema),
  async (req, res) => {
    await AuthService.resendForgetPasswordOTP(req.body.email);
    return successResponse({
      res,
      msg: "Check Your Inbox",
    });
  },
);

authController.post(
  "/verify-forget-password-otp",
  validation(authValidation.verifyOTPForgetPasswordSchema),
  async (req, res) => {
    await AuthService.verfiyForgetPasswordOTP(req.body);
    return successResponse({
      res,
    });
  },
);

authController.post(
  "/reset-password",
  validation(authValidation.verifyOTPForgetPasswordSchema),
  async (req, res) => {
    await AuthService.resetPassword(req.body);
    return successResponse({
      res,
    });
  },
);

authController.post(
  "/signup/gmail",
  validation(authValidation.signupWithGmailSchema),
  async (req, res) => {
    const { status, result } = await AuthService.signupGmail(req.body.idToken);
    return successResponse({ res, statusCode: status, data: result });
  },
);

export default authController;
