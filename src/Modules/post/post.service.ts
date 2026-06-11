import type { Types } from "mongoose";
import postRepo from "../../DB/Repo/post.repo.js";
import type { CreatePostDto, FindPostDto, UpdatePostDto } from "./post.dto.js";
import userRepo from "../../DB/Repo/user.repo.js";
import {
  BadRequestException,
  NotFoundExpection,
} from "../../common/exceptions/domin.exception.js";
import redisService from "../../DB/Redis/redis.service.js";
import notificationService from "../../common/notification/notification.service.js";
import s3bucketService from "../../common/S3Bucket/s3bucket.service.js";
import type { IHUser } from "../../DB/Models/User.model.js";
import { PostPrivacyEnum } from "../../common/enums/posts.enum.js";

class PostService {
  private _postRepo = postRepo;
  private _userRepo = userRepo;
  private _redisService = redisService;
  private _notificationService = notificationService;
  private _s3BucketService = s3bucketService;

  async createPost(
    bodyData: CreatePostDto,
    userId: Types.ObjectId | string,
    files?: Express.Multer.File[],
  ) {
    if (bodyData.tags) {
      const mentionedUsers = await this._userRepo.find({
        filter: {
          _id: { $in: bodyData.tags },
        },
      });

      if (bodyData.tags.length != mentionedUsers?.length) {
        throw new BadRequestException("failed to find some tagged users");
      }
    }

    const post = this._postRepo.getDBDoc(bodyData);

    if (files?.length) {
      const filesPaths = await this._s3BucketService.uploadFiles({
        files: files as Express.Multer.File[],
        path: `/Post/${post?._id}`,
      });
      post.attachments = filesPaths;
    }

    for (const tag of bodyData.tags || []) {
      const tokens = await this._redisService.getMembersFCMTokens(tag);
      if (tokens.length) {
        await this._notificationService.sendNotifications({
          tokens,
          data: {
            title: "post tagged",
            body: JSON.stringify({
              postId: post?._id,
              message: "you have been mentioned",
            }),
          },
        });
      }
    }

    post.createdBy = userId as Types.ObjectId;

    return await post.save();
  }

  async updatePost(
    bodyData: UpdatePostDto,
    postId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
    files?: Express.Multer.File[],
  ) {
    const post = await this._postRepo.findOne({
      filter: { _id: postId, createdBy: userId },
    });

    if (!post) {
      throw new NotFoundExpection("Post not found");
    }

    if (
      !post.content &&
      !bodyData.content &&
      !post.attachments?.length &&
      !files?.length &&
      post.attachments?.length == bodyData.removeFiles?.length
    ) {
      throw new BadRequestException("Post can not be empty");
    }

    if (bodyData.tags) {
      const mentionedUsers = await this._userRepo.find({
        filter: {
          _id: { $in: bodyData.tags },
        },
      });

      if (bodyData.tags.length != mentionedUsers?.length) {
        throw new BadRequestException("failed to find some tagged users");
      }
    }

    let uploadedFiles: string[] = [];

    if (files?.length) {
      const filesPaths = await this._s3BucketService.uploadFiles({
        files: files as Express.Multer.File[],
        path: `/Post/${post?._id}`,
      });
      uploadedFiles = filesPaths;
    }

    if (bodyData.removeFiles?.length) {
      const removedFiles: { Key: string }[] = bodyData.removeFiles.map(
        (path) => {
          return { Key: path };
        },
      );
      await this._s3BucketService.deleteFiles(removedFiles);
    }

    for (const tag of bodyData.tags || []) {
      const tokens = await this._redisService.getMembersFCMTokens(tag);
      if (tokens.length) {
        await this._notificationService.sendNotifications({
          tokens,
          data: {
            title: "post tagged",
            body: JSON.stringify({
              postId: post?._id,
              message: "you have been mentioned",
            }),
          },
        });
      }
    }

    return await this._postRepo.findOneAndUpdate({
      filter: { _id: postId },
      update: [
        {
          $set: {
            content: bodyData.content || post.content,
            privacy: bodyData.privacy || post.privacy,
            tags: {
              $setUnion: [
                {
                  $setDifference: ["$tags", bodyData.removeTags || []],
                },
                bodyData.tags || [],
              ],
            },
            attachments: {
              $setUnion: [
                {
                  $setDifference: ["$attachments", bodyData.removeFiles || []],
                },
                uploadedFiles || [],
              ],
            },
          },
        },
      ],
    });
  }

  async findPost(user: IHUser, queryData: FindPostDto) {
    const searchQuery = queryData.search?.length
      ? { content: { $regex: queryData.search as string, $options: "i" } }
      : {};

    return await this._postRepo.paginate({
      filter: {
        $or: this._postRepo.checkPostPrivacy(user),
        ...searchQuery,
      },
      page: queryData.page as number,
      size: queryData.size as number,
      options: {
        populate: [{ path: "comments", populate: { path: "commentId" } }],
      },
    });
  }

  async likeOrDislikePost(
    postId: Types.ObjectId | string,
    react: number | string,
    user: IHUser,
  ) {
    const updateQuery =
      react == 1
        ? { $addToSet: { likes: user._id } }
        : { pull: { likes: user._id } };

    const post = await this._postRepo.findOneAndUpdate({
      filter: {
        id: postId,
        $or: this._postRepo.checkPostPrivacy(user),
      },
      update: updateQuery,
      options: { new: true },
    });

    if (!post) {
      throw new NotFoundExpection("Post Not Found");
    }
    return post;
  }
}

export default new PostService();
