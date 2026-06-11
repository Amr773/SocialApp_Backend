import type { NextFunction, Request, Response } from "express";
import {
  BadRequestException,
  MapGQLError,
} from "../common/exceptions/domin.exception.js";
import { type ZodType, z } from "zod";
import { GenderEnum } from "../common/enums/user.enums.js";
import { Types } from "mongoose";

type KeyReqType = keyof Request;

export function validation(
  validationSchema: Partial<Record<KeyReqType, ZodType>>,
  filesInBody = false,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const validatoinErrs: { path: PropertyKey[]; message: string }[] = [];

    for (const key of Object.keys(validationSchema) as KeyReqType[]) {
      if (validationSchema[key] == undefined) {
        continue;
      }

      if (key == "body" && filesInBody == true) {
        req.body.files = req.files;
      }

      const validationResult = validationSchema[key].safeParse(req[key]);
      if (!validationResult.success) {
        validatoinErrs.push(
          ...validationResult.error.issues.map((ele: any) => {
            return { path: ele.path, message: ele.message };
          }),
        );
      }
    }

    if (validatoinErrs.length > 0) {
      throw new BadRequestException("invalid validation", { validatoinErrs });
    }

    next();
  };
}

export function validationGQL<T = any>(validationSchema: ZodType, value: T) {
  const validationResult = validationSchema.safeParse(value);
  if (!validationResult.success) {
    MapGQLError(
      new BadRequestException(
        "validation error",
        validationResult.error.issues.map((ele) => {
          return { path: ele.path, message: ele.message };
        }),
      ),
    );
  }
}

export function validationRealTime<T = any>(
  validationSchema: ZodType,
  value: T,
) {
  const validationResult = validationSchema.safeParse(value);
  if (!validationResult.success) {
    throw new BadRequestException(
      "validation error",
      validationResult.error.issues.map((ele) => {
        return { path: ele.path, message: ele.message };
      }),
    );
  }
}

export const commonValidationFields = {
  id: z.string().refine((value) => {
    return Types.ObjectId.isValid(value);
  }, "invalid objectId"),
  userName: z.string().min(3).max(10),
  password: z
    .string()
    .regex(
      new RegExp(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,16}/),
    ),
  email: z.email(),
  age: z.number().positive(),
  gender: z.enum(GenderEnum),
  phone: z.string().regex(new RegExp(/^(\+201|00201|01)(0|1|2|5)\d{8}$/)),
  otp: z.string().regex(new RegExp(/\d{6}/)),
};
