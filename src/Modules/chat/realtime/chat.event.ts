import type { Server } from "socket.io";
import type { SocketAuthType } from "../../../common/interfaces/express.interface.js";
import redisService from "../../../DB/Redis/redis.service.js";
import { validationRealTime } from "../../../MIddlewares/validation.middleware.js";
import chatService from "../chat.service.js";
import chatRepo from "../../../DB/Repo/chat.repo.js";
import {
  getChatSchema,
  joinRoomSchema,
  reactMessageSchema,
  sendGroupMessageSchema,
  sendMessageSchema,
} from "../chat.validation.js";

class ChatEvents {
  private _chatService = chatService;
  private _redisService = redisService;

  getChatEvents(socket: SocketAuthType) {
    return socket.on("getChat", async (args) => {
      validationRealTime(getChatSchema.params, args);
    });
  }

  sendMessage(socket: SocketAuthType, io: Server) {
    return socket.on("sendMessage", async (args) => {
      validationRealTime(sendMessageSchema.body, args);
      const result = await this._chatService.sendMessage(args, socket.data.user);

      const socketIds = await this._redisService.getMemberSocketIoIds(
        socket.data.user._id,
      );

      io.to(socketIds).emit("successMessage", result);

      const socketIdsAnotherUser =
        await this._redisService.getMemberSocketIoIds(args.sendTo);

      if (socketIdsAnotherUser.length) {
        io.to(socketIdsAnotherUser).emit("newMessage", {
          ...result,
          from: socket.data.user,
        });
      }
    });
  }

  sendGroupMessage(socket: SocketAuthType, io: Server) {
    return socket.on("sendGroupMessage", async (args) => {
      validationRealTime(sendGroupMessageSchema.body, args);
      const result = await this._chatService.sendGroupMessage(
        args,
        socket.data.user,
      );

      const socketIds = await this._redisService.getMemberSocketIoIds(
        socket.data.user._id,
      );

      io.to(socketIds).emit("successMessage", result);

      io.to(result.roomId).emit("newMessage", {
        ...result,
        from: socket.data.user,
      });
    });
  }

  reactMessage(socket: SocketAuthType, io: Server) {
    return socket.on("reactMessage", async (args) => {
      validationRealTime(reactMessageSchema.body, args);
      const result = await this._chatService.reactMessage(
        args,
        socket.data.user,
      );

      const payload = {
        ...result,
        reactedBy: socket.data.user._id,
      };

      if (result.roomId) {
        io.to(result.roomId).emit("messageReacted", payload);
        return;
      }

      const chat = await chatRepo.findOne({
        filter: { _id: args.chatId },
      });

      for (const participantId of chat?.participants ?? []) {
        const socketIds =
          await this._redisService.getMemberSocketIoIds(participantId);

        if (socketIds.length) {
          io.to(socketIds).emit("messageReacted", payload);
        }
      }
    });
  }

  joinRoom(socket: SocketAuthType) {
    return socket.on("join_room", async (args) => {
      validationRealTime(joinRoomSchema.body, args);
      socket.join(args.roomId);
    });
  }
}

export default new ChatEvents();
