import type { Types } from "mongoose";
import notificationService from "../../common/notification/notification.service.js";
import s3bucketService from "../../common/S3Bucket/s3bucket.service.js";
import redisService from "../../DB/Redis/redis.service.js";
import commentRepo from "../../DB/Repo/comment.repo.js";
import postRepo from "../../DB/Repo/post.repo.js";
import userRepo from "../../DB/Repo/user.repo.js";
import {
  BadRequestException,
  NotFoundExpection,
} from "../../common/exceptions/domin.exception.js";
import type { IHUser } from "../../DB/Models/User.model.js";
import type { IPost } from "../../DB/Models/Post.model.js";

class CommentService {
  private _commentRepo = commentRepo;
  private _postRepo = postRepo;
  private _userRepo = userRepo;
  private _redisService = redisService;
  private _notificationService = notificationService;
  private _s3BucketService = s3bucketService;

  async createComment(
    bodyData: any,
    user: IHUser,
    postId: Types.ObjectId | string,
    files?: Express.Multer.File[],
  ) {
    const { tags } = bodyData;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
        $or: this._postRepo.checkPostPrivacy(user),
      },
    });

    if (!post) {
      throw new NotFoundExpection("Post Not Found");
    }

    const comment = this._commentRepo.getDBDoc(bodyData);

    if (tags?.length) {
      const mentionedUsers = await this._userRepo.find({
        filter: {
          _id: { $in: tags },
        },
      });

      if (tags.length != mentionedUsers?.length) {
        throw new BadRequestException("failed to find some tagged users");
      }
      for (const tag of tags || []) {
        const tokens = await this._redisService.getMembersFCMTokens(tag);
        if (tokens.length) {
          await this._notificationService.sendNotifications({
            tokens,
            data: {
              title: "comment tagged",
              body: JSON.stringify({
                commentId: comment._id,
                message: "you have been tagged in a comment",
              }),
            },
          });
        }
      }
    }

    if (files?.length) {
      const filesPaths = await this._s3BucketService.uploadFiles({
        files: files as Express.Multer.File[],
        path: `/Post/${post?._id}/comment/${comment._id}`,
      });
      comment.attachments = filesPaths;
    }

    comment.createdBy = user._id as Types.ObjectId;
    comment.postId = post._id as Types.ObjectId;

    return await comment.save();
  }

  async replyComment(
    bodyData: any,
    user: IHUser,
    postId: Types.ObjectId | string,
    commentId: Types.ObjectId | string,
    files?: Express.Multer.File[],
  ) {
    const { tags } = bodyData;

    // const post = await this._postRepo.findOne({
    //   filter: {
    //     _id: postId,
    //     $or: this._postRepo.checkPostPrivacy(user),
    //   },
    // });

    // if (!post) {
    //   throw new NotFoundExpection("Post Not Found");
    // }

    // const parentComment = await this._commentRepo.findById({ id: commentId });

    // if (!parentComment) {
    //   throw new NotFoundExpection("Comment Not Found");
    // }

    const parentComment = await this._commentRepo.findOne({
      filter: {
        _id: commentId,
        postId,
      },
      options: {
        populate: [
          {
            path: "postId",
            match: {
              $or: this._postRepo.checkPostPrivacy(user),
            },
          },
        ],
      },
    });

    if (!parentComment || !(parentComment.postId as IPost)) {
      throw new NotFoundExpection("Comment Not Found");
    }

    const comment = this._commentRepo.getDBDoc(bodyData);

    if (tags?.length) {
      const mentionedUsers = await this._userRepo.find({
        filter: {
          _id: { $in: tags },
        },
      });

      if (tags.length != mentionedUsers?.length) {
        throw new BadRequestException("failed to find some tagged users");
      }
      for (const tag of tags || []) {
        const tokens = await this._redisService.getMembersFCMTokens(tag);
        if (tokens.length) {
          await this._notificationService.sendNotifications({
            tokens,
            data: {
              title: "comment tagged",
              body: JSON.stringify({
                commentId: comment._id,
                message: "you have been tagged in a comment",
              }),
            },
          });
        }
      }
    }

    if (files?.length) {
      const filesPaths = await this._s3BucketService.uploadFiles({
        files: files as Express.Multer.File[],
        path: `/Post/${postId}/comment/${comment._id}`,
      });
      comment.attachments = filesPaths;
    }

    comment.createdBy = user._id as Types.ObjectId;
    comment.postId = postId as Types.ObjectId;
    comment.commentId = comment._id;

    return await comment.save();
  }

  async getComment(commentId: string | Types.ObjectId, user: IHUser) {
    const comment = await this._commentRepo.findById({
      id: commentId,
      options: {
        populate: [
          {
            path: "postId",
            match: {
              $or: this._postRepo.checkPostPrivacy(user),
            },
          },
          {
            path: "commentId",
          },
        ],
      },
    });

    if (!comment || !comment.postId) {
      throw new NotFoundExpection("Comment Not Found");
    }
  }
}

export default new CommentService();
