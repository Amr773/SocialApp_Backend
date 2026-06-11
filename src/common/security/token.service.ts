import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { randomUUID } from "crypto";
import {
  TOKEN_SIGNATURE_USER_REFRESH,
  TOKEN_SIGNATURE_ADMIN,
  TOKEN_SIGNATURE_ADMIN_REFRESH,
  TOKEN_SIGNATURE_USER,
} from "../../config/config.service.js";
import { TokenTypeEnum } from "../enums/token.enum.js";
import { RoleEnum } from "../enums/user.enums.js";
import type { IHUser } from "../../DB/Models/User.model.js";
import {
  BadRequestException,
  UnauthroizedException,
} from "../exceptions/domin.exception.js";
import redisService from "../../DB/Redis/redis.service.js";
import userRepo from "../../DB/Repo/user.repo.js";

class TokenService {
  private _redisService = redisService;
  private _userRepo = userRepo;
  constructor() {}
  getSignature(role = RoleEnum.User) {
    let refreshSignature = "";
    let accessSignature = "";
    switch (role) {
      case RoleEnum.User:
        refreshSignature = TOKEN_SIGNATURE_USER_REFRESH;
        accessSignature = TOKEN_SIGNATURE_USER;
        break;

      case RoleEnum.Admin:
        refreshSignature = TOKEN_SIGNATURE_ADMIN_REFRESH;
        accessSignature = TOKEN_SIGNATURE_ADMIN;
        break;
    }

    return { accessSignature, refreshSignature };
  }

  generateToken({
    payload = {},
    signature,
    options = {},
  }: {
    payload?: string | object;
    signature: string;
    options?: SignOptions;
  }) {
    return jwt.sign(payload, signature, options);
  }

  verifyToken({ token, signature }: { token: string; signature: string }) {
    return jwt.verify(token, signature);
  }

  decodeToken(token: string) {
    return jwt.decode(token);
  }

  generateAccAndRefTokens(user: IHUser) {
    const { accessSignature, refreshSignature } = this.getSignature(user.role);

    const tokenId = randomUUID();

    const access_token = this.generateToken({
      signature: accessSignature,
      options: {
        audience: [String(user.role), TokenTypeEnum.access],
        expiresIn: 60 * 15,
        subject: user._id.toString(),
        jwtid: tokenId,
      },
    });

    const refresh_token = this.generateToken({
      signature: refreshSignature,
      options: {
        audience: [String(user.role), TokenTypeEnum.refresh],
        expiresIn: "1y",
        subject: user._id.toString(),
        jwtid: tokenId,
      },
    });

    return { access_token, refresh_token };
  }

  async checkToken(token: string, tokenTypeParam = TokenTypeEnum.access) {
    const decodedToken = this.decodeToken(token) as JwtPayload;

    if (!decodedToken || !decodedToken.aud) {
      throw new UnauthroizedException("You need to login first");
    }

    const [userRole, tokenType] = decodedToken.aud;

    if (tokenType != tokenTypeParam) {
      throw new BadRequestException("invalid token type");
    }

    const { accessSignature, refreshSignature } = this.getSignature(
      Number(userRole),
    );

    const verifiedToken = this.verifyToken({
      token: token,
      signature:
        tokenTypeParam == TokenTypeEnum.access
          ? accessSignature
          : refreshSignature,
    }) as JwtPayload;

    if (
      await redisService.get(
        redisService.blackListTokenKey({
          userId: verifiedToken.sub as string,
          tokenId: verifiedToken.jti as string,
        }),
      )
    ) {
      throw new UnauthroizedException("Please Login Again");
    }

    const user = await userRepo.findById({
      id: verifiedToken.sub as string,
    });

    if (!user) {
      throw new UnauthroizedException(
        "Account not found or login time run out",
      );
    }

    if (new Date(verifiedToken.iat! * 1000) < user.changeCreditTime) {
      throw new UnauthroizedException("Please Login Again");
    }
    return {
      user,
      verifiedToken,
    };
  }
}

export default new TokenService();
