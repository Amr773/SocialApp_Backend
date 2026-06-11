import z from "zod";
import { GenderEnum } from "../../common/enums/user.enums.js";
import { commonValidationFields } from "../../MIddlewares/validation.middleware.js";

export const loginSchema = {
  body: z.strictObject({
    email: commonValidationFields.email,
    password: commonValidationFields.password,
    FCM: z.string().optional(),
  }),
};

export const signupSchema = {
  body: loginSchema.body
    .extend({
      userName: commonValidationFields.userName,
      confirmPassword: z.string(),
      age: commonValidationFields.age.optional(),
      gender: commonValidationFields.gender.optional(),
      phone: commonValidationFields.phone.optional(),
    })
    .refine(
      (data) => {
        return data.password === data.confirmPassword;
      },
      {
        error: "Password and Confirm Password must match",
      },
    ),
};

export const confirmEmailSchema = {
  body: z.object({
    email: commonValidationFields.email,
    otp: commonValidationFields.otp,
  }),
};

export const resendConfirmEmailSchema = {
  body: z.object({
    email: commonValidationFields.email,
  }),
};

export const sendForgetPasswordSchema = {
  body: z.object({
    email: commonValidationFields.email,
  }),
};

export const reSendForgetPasswordSchema = {
  body: z.object({
    email: commonValidationFields.email,
  }),
};

export const verifyOTPForgetPasswordSchema = {
  body: z.object({
    email: commonValidationFields.email,
    otp: commonValidationFields.otp,
  }),
};

export const resetForgetPasswordSchema = {
  body: verifyOTPForgetPasswordSchema.body.extend({
    password: commonValidationFields.password,
  }),
};

export const signupWithGmailSchema = {
  body: z.object({
    idToken: z.string(),
  }),
};
