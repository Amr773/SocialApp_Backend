import type { JwtPayload } from "jsonwebtoken";
import type { Types } from "mongoose";
import userRepo from "../../DB/Repo/user.repo.js";
import tokenService from "../../common/security/token.service.js";
import emailService from "../../common/email/email.service.js";
import redisService from "../../DB/Redis/redis.service.js";
import s3bucketService from "../../common/S3Bucket/s3bucket.service.js";
import type { IHUser } from "../../DB/Models/User.model.js";
import { randomUUID } from "node:crypto";
import type { ProfilePicDto } from "./user.dto.js";
import chatRepo from "../../DB/Repo/chat.repo.js";
import { ChatTypeEnum } from "../../common/enums/chat.enum.js";

class UserService {
  private _userRepo = userRepo;
  private _redisService = redisService;
  private _s3BucketService = s3bucketService;
  private _chatRepo = chatRepo;

  async getUserData(user: IHUser) {
    await user.populate([{ path: "friends" }]);
    const groups = await this._chatRepo.find({
      filter: {
        participants: { $in: [user._id] },
        type: ChatTypeEnum.OVM,
      },
    });
    return { user, groups };
  }

  async logOut(
    userId: string | Types.ObjectId,
    tokenData: JwtPayload,
    logoutOptions: string,
  ) {
    if (logoutOptions == "all") {
      await this._userRepo.updateOne({
        filter: { _id: userId },
        update: { changeCreditTime: new Date() },
      });
    } else {
      await this._redisService.set({
        key: this._redisService.blackListTokenKey({
          userId: userId as string,
          tokenId: tokenData.jti as string,
        }),
        value: tokenData.jti as string,
        exValue: 60 * 60 * 24 * 365 - (Date.now() / 1000 - tokenData.iat!),
      });
    }
  }

  async uploadProfilePic(bodyData: ProfilePicDto, user: IHUser) {
    const { key, url } =
      await this._s3BucketService.createPreSignedUrlUploadFile({
        contentType: bodyData.contentType,
        originalNmae: bodyData.originalName,
        path: `user/${randomUUID}_${user._id}/profilePic`,
      });

    if (user.profilePic) {
      await this._s3BucketService.deleteFile(user.profilePic);
    }

    user.profilePic = key;
    await user.save();
    return { key, url };
  }

  async uploadCoverPics(files: Express.Multer.File[], user: IHUser) {
    const keys = await this._s3BucketService.uploadFiles({
      files,
      path: `user/${randomUUID}_${user._id}/coverPics`,
    });

    if (user.coverPics.length) {
      await Promise.all(
        user.coverPics.map((coverPic) => {
          return this._s3BucketService.deleteFile(coverPic);
        }),
      );
    }

    user.coverPics = keys;
    await user.save();
    return keys;
  }

  async deleteUser(user: IHUser) {
    await user.deleteOne();

    const files = await this._s3BucketService.listFolderKeys(
      `user/${user._id}`,
    );

    const Keys = files.Contents?.map((file) => {
      return { Key: file.Key };
    });

    await this._s3BucketService.deleteFiles(Keys as { Key: string }[]);
  }
}
export default new UserService();
