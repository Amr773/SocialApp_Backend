import z from "zod";
import { commonValidationFields } from "../../MIddlewares/validation.middleware.js";

const messageBodyFields = {
  content: z.string().min(1).max(5000).optional(),
  tags: z.array(commonValidationFields.id).optional(),
  attachments: z.array(z.string()).optional(),
  files: z.any().optional(),
};

function validateMessageBody(
  args: {
    content?: string | undefined;
    tags?: string[] | undefined;
    attachments?: string[] | undefined;
    files?: unknown;
  },
  ctx: z.RefinementCtx,
) {
  const hasAttachments =
    !!args.attachments?.length ||
    (Array.isArray(args.files) && args.files.length > 0);

  if (!hasAttachments && !args.content) {
    ctx.addIssue({
      code: "custom",
      path: ["content"],
      message: "You should add content at least or upload one attachment",
    });
  }

  const uniqueTags = [...new Set(args.tags ?? [])];

  if (uniqueTags.length != args.tags?.length) {
    ctx.addIssue({
      code: "custom",
      path: ["tags"],
      message: "duplicated values",
    });
  }
}

const messageBodySchema = z
  .object(messageBodyFields)
  .superRefine(validateMessageBody);

export const getChatSchema = {
  params: z.object({
    userId: commonValidationFields.id,
  }),
};

export const sendMessageSchema = {
  body: messageBodySchema.extend({
    sendTo: commonValidationFields.id,
  }),
};

export const createGroupSchema = {
  body: z.object({
    group: z.string().min(3).max(100),
    participants: z.preprocess(
      (value) => (typeof value === "string" ? JSON.parse(value) : value),
      z.array(commonValidationFields.id).min(1),
    ),
  }),
};

export const getGroupChatSchema = {
  params: z.object({
    groupId: commonValidationFields.id,
  }),
};

export const sendGroupMessageSchema = {
  body: messageBodySchema.extend({
    groupId: commonValidationFields.id,
  }),
};

export const sendGroupMessageByParamsSchema = {
  params: z.object({
    groupId: commonValidationFields.id,
  }),
  body: messageBodySchema,
};

export const reactMessageSchema = {
  body: z.object({
    chatId: commonValidationFields.id,
    messageId: commonValidationFields.id,
    react: z.coerce.number().refine((value) => value === 0 || value === 1, {
      message: "react must be 0 or 1",
    }),
  }),
};

export const joinRoomSchema = {
  body: z.object({
    roomId: z.uuid(),
  }),
};
