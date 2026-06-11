import type { Request } from "express";
import type { FileFilterCallback } from "multer";
import { BadRequestException } from "../exceptions/domin.exception.js";

export const allowedFileFormats = {
  img: ["image/png", "image/jpg"],
  video: ["video/mp4"],
  pdf: ["application/pdf"],
};

export function fileFilter(allowedFileFormats: string[]) {
  return (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (!allowedFileFormats.includes(file.mimetype)) {
      return cb(new BadRequestException("invalid format"));
    }

    return cb(null, true);
  };
}

