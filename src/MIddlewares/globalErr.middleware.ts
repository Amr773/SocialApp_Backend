import type { NextFunction, Request, Response } from "express";

interface IError extends Error {
  statusCode: number;
}

export function globalErrHandlingMiddleware(
  err: IError,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  res.status(err.statusCode || 400).json({
    errMsg: err.message,
    stack: err.stack,
    err,
    cause: err.cause,
  });
}
