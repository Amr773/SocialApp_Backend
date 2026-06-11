import type z from "zod";
import type {
  createGroupSchema,
  getChatSchema,
  getGroupChatSchema,
  joinRoomSchema,
  reactMessageSchema,
  sendGroupMessageSchema,
  sendMessageSchema,
} from "./chat.validation.js";

export type GetChatDto = z.infer<typeof getChatSchema.params>;

export type SendMessageDto = z.infer<typeof sendMessageSchema.body>;

export type CreateGroupDto = z.infer<typeof createGroupSchema.body>;

export type GetGroupChatDto = z.infer<typeof getGroupChatSchema.params>;

export type SendGroupMessageDto = z.infer<typeof sendGroupMessageSchema.body>;

export type ReactMessageDto = z.infer<typeof reactMessageSchema.body>;

export type JoinRoomDto = z.infer<typeof joinRoomSchema.body>;
