import { Types } from "mongoose";
import type { IHUser } from "../../DB/Models/User.model.js";
import chatRepo from "../../DB/Repo/chat.repo.js";
import {
  BadRequestException,
  NotFoundExpection,
} from "../../common/exceptions/domin.exception.js";
import { ChatTypeEnum } from "../../common/enums/chat.enum.js";
import userRepo from "../../DB/Repo/user.repo.js";
import s3bucketService from "../../common/S3Bucket/s3bucket.service.js";
import redisService from "../../DB/Redis/redis.service.js";
import notificationService from "../../common/notification/notification.service.js";
import { randomUUID } from "node:crypto";
import type {
  CreateGroupDto,
  ReactMessageDto,
  SendGroupMessageDto,
  SendMessageDto,
} from "./chat.dto.js";

type MessageInput = {
  content?: string | undefined;
  tags?: string[] | undefined;
  attachments?: string[] | undefined;
};

class ChatService {
  private _chatReop = chatRepo;
  private _userReop = userRepo;
  private _s3BucketService = s3bucketService;
  private _redisService = redisService;
  private _notificationService = notificationService;

  private async validateTags(tags?: string[]) {
    if (!tags?.length) {
      return;
    }

    const mentionedUsers = await this._userReop.find({
      filter: {
        _id: { $in: tags },
      },
    });

    if (tags.length != mentionedUsers?.length) {
      throw new BadRequestException("failed to find some tagged users");
    }
  }

  private async notifyTaggedUsers(
    tags: string[] | undefined,
    data: { title: string; chatId: string; message: string },
  ) {
    for (const tag of tags ?? []) {
      const tokens = await this._redisService.getMembersFCMTokens(tag);
      if (tokens.length) {
        await this._notificationService.sendNotifications({
          tokens,
          data: {
            title: data.title,
            body: JSON.stringify({
              chatId: data.chatId,
              message: data.message,
            }),
          },
        });
      }
    }
  }

  private async buildMessage(
    bodyData: MessageInput,
    user: IHUser,
    files?: Express.Multer.File[],
    uploadPath?: string,
  ) {
    await this.validateTags(bodyData.tags);

    let attachmentPaths = bodyData.attachments ?? [];

    if (files?.length && uploadPath) {
      const uploadedPaths = await this._s3BucketService.uploadFiles({
        files,
        path: uploadPath,
      });
      attachmentPaths = [...attachmentPaths, ...uploadedPaths];
    }

    if (!bodyData.content && !attachmentPaths.length) {
      throw new BadRequestException(
        "Message must have content or at least one attachment",
      );
    }

    return {
      content: bodyData.content,
      tags: bodyData.tags?.map((tag) =>
        Types.ObjectId.createFromHexString(tag),
      ),
      attachments: attachmentPaths.length ? attachmentPaths : undefined,
      createdBy: user._id,
    };
  }

  async getChat(participantId: string, user: IHUser) {
    const chat = await this._chatReop.findOne({
      filter: {
        participants: {
          $all: [user._id, Types.ObjectId.createFromHexString(participantId)],
        },
        type: ChatTypeEnum.OVO,
      },
      options: {
        populate: [
          { path: "participants" },
          { path: "messages.tags", select: "userName profilePic" },
          { path: "messages.createdBy", select: "userName profilePic" },
          { path: "messages.likes", select: "userName profilePic" },
        ],
      },
    });

    if (!chat) {
      throw new NotFoundExpection("No chat found");
    }

    return { chat };
  }

  async sendMessage(
    bodyData: SendMessageDto,
    user: IHUser,
    files?: Express.Multer.File[],
  ) {
    const { sendTo, ...messageData } = bodyData;
    const message = await this.buildMessage(
      messageData,
      user,
      files,
      `chat/ovo/${user._id}_${sendTo}`,
    );

    let chat = await this._chatReop.findOneAndUpdate({
      filter: {
        participants: {
          $all: [user._id, Types.ObjectId.createFromHexString(sendTo)],
        },
        type: ChatTypeEnum.OVO,
      },
      update: {
        $push: {
          messages: message,
        },
      },
      options: { new: true },
    });

    if (!chat) {
      const newChat = await this._chatReop.create({
        data: {
          participants: [
            user._id,
            Types.ObjectId.createFromHexString(sendTo),
          ],
          messages: [message],
          createdBy: user._id,
          type: ChatTypeEnum.OVO,
        },
      });
      chat = Array.isArray(newChat) ? newChat[0]! : newChat;
    }

    await this.notifyTaggedUsers(bodyData.tags, {
      title: "chat tagged",
      chatId: chat._id.toString(),
      message: "you have been tagged in a message",
    });

    const savedMessage = chat.messages.at(-1);

    return { chatId: chat._id, message: savedMessage, sendTo };
  }

  async createGroup(
    bodyData: CreateGroupDto,
    file: Express.Multer.File | undefined,
    user: IHUser,
  ) {
    const { participants, group: groupName } = bodyData;
    const users = await this._userReop.find({
      filter: {
        _id: { $in: participants },
      },
    });

    if (users.length != participants.length) {
      throw new NotFoundExpection("Fail to find all users");
    }

    const roomId = randomUUID();

    let groupPath: string = "";

    if (file) {
      groupPath = await this._s3BucketService.uploadFile({
        file,
        path: `chat/group/${roomId}`,
      });
    }

    const chat = await this._chatReop.create({
      data: {
        participants: [
          user._id,
          ...participants.map((participantsId) =>
            Types.ObjectId.createFromHexString(participantsId),
          ),
        ],
        createdBy: user._id,
        type: ChatTypeEnum.OVM,
        group: groupName,
        group_image: groupPath,
        roomId,
      },
    });

    return { chat };
  }

  async getGroupChat(groupId: string, user: IHUser) {
    const chat = await this._chatReop.findOne({
      filter: {
        _id: groupId,
        participants: {
          $in: [user._id],
        },
        type: ChatTypeEnum.OVM,
      },
      options: {
        populate: [
          { path: "participants" },
          { path: "messages.tags", select: "userName profilePic" },
          { path: "messages.createdBy", select: "userName profilePic" },
          { path: "messages.likes", select: "userName profilePic" },
        ],
      },
    });

    if (!chat) {
      throw new NotFoundExpection("No group chat found");
    }

    return { chat };
  }

  async sendGroupMessage(
    bodyData: SendGroupMessageDto,
    user: IHUser,
    files?: Express.Multer.File[],
  ) {
    const { groupId, ...messageData } = bodyData;
    const message = await this.buildMessage(
      messageData,
      user,
      files,
      `chat/ovm/${groupId}`,
    );

    const chat = await this._chatReop.findOneAndUpdate({
      filter: {
        _id: groupId,
        participants: {
          $in: [user._id],
        },
        type: ChatTypeEnum.OVM,
      },
      update: {
        $push: {
          messages: message,
        },
      },
      options: { new: true },
    });

    if (!chat) {
      throw new NotFoundExpection("no group found");
    }

    await this.notifyTaggedUsers(bodyData.tags, {
      title: "group chat tagged",
      chatId: chat._id.toString(),
      message: "you have been tagged in a group message",
    });

    const savedMessage = chat.messages.at(-1);

    return {
      roomId: chat.roomId,
      chatId: chat._id,
      message: savedMessage,
      groupId,
    };
  }

  async reactMessage(bodyData: ReactMessageDto, user: IHUser) {
    const { chatId, messageId, react } = bodyData;
    const messageObjectId = Types.ObjectId.createFromHexString(messageId);

    const chat = await this._chatReop.findOne({
      filter: {
        _id: chatId,
        participants: { $in: [user._id] },
        "messages._id": messageObjectId,
      },
    });

    if (!chat) {
      throw new NotFoundExpection("Chat or message not found");
    }

    const update =
      react == 1
        ? { $addToSet: { "messages.$[msg].likes": user._id } }
        : { $pull: { "messages.$[msg].likes": user._id } };

    const updatedChat = await this._chatReop.findOneAndUpdate({
      filter: { _id: chatId },
      update,
      options: {
        new: true,
        arrayFilters: [{ "msg._id": messageObjectId }],
        populate: [
          { path: "messages.likes", select: "userName profilePic" },
        ],
      },
    });

    const updatedMessage = updatedChat?.messages.find(
      (message) => message._id?.equals(messageObjectId),
    );

    return {
      chatId,
      message: updatedMessage,
      roomId: updatedChat?.roomId,
    };
  }
}

export default new ChatService();
