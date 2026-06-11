import type { NextFunction, Request, Response } from "express";
import { TokenTypeEnum } from "../common/enums/token.enum.js";
import {
  BadRequestException,
  UnauthroizedException,
} from "../common/exceptions/domin.exception.js";
import tokenService from "../common/security/token.service.js";

export function authentication(tokenTypeParam = TokenTypeEnum.access) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { authorization } = req.headers;

    if (!authorization) {
      throw new UnauthroizedException("You need to login first");
    }

    const [BearerKey, token] = authorization.split(" ");

    if (BearerKey != "Bearer") {
      throw new BadRequestException("invalid bearer key");
    }

    if (!token) {
      throw new UnauthroizedException("You need to login first");
    }
    const { user, verifiedToken } = await tokenService.checkToken(
      token,
      tokenTypeParam,
    );
    req.user = user;
    req.tokenPayload = verifiedToken;

    next();
  };
}
