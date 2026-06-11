import z from "zod";
import { PostPrivacyEnum } from "../../common/enums/posts.enum.js";
import { Types } from "mongoose";
import { commonValidationFields } from "../../MIddlewares/validation.middleware.js";

export const createPostSchema = {
  body: z
    .object({
      content: z.string().min(3).max(1000).optional(),
      tags: z.array(z.string()).optional(),
      likes: z.array(z.string()).optional(),
      attachments: z.any().optional(),
      files: z.any().optional(),
      privacy: z.coerce.number().default(PostPrivacyEnum.PUBILC),
    })
    .superRefine((args, ctx) => {
      if (!args.attachments?.length && !args.content) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "You should add content at least or upload one attachment",
        });
      }

      for (const tag of args.tags as string[]) {
        if (!Types.ObjectId.isValid(tag)) {
          ctx.addIssue({
            code: "custom",
            path: ["tags"],
            message: `invalid tag objectID ${tag}`,
          });
        }
      }

      const uniqueTags = [...new Set(args.tags)];

      if (uniqueTags.length != args.tags?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["tags"],
          message: "duplicated values",
        });
      }
    }),
};

export const findPostSchema = {
  query: z.object({
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    search: z.string().optional(),
  }),
};

export const updatePostSchema = {
  body: z
    .object({
      content: z.string().min(3).max(1000).optional(),
      tags: z.array(commonValidationFields.id).optional(),
      removeTags: z.array(commonValidationFields.id).optional(),
      likes: z.array(z.string()).optional(),
      attachments: z.any().optional(),
      files: z.any().optional(),
      removeFiles: z.array(z.string()).optional(),
      privacy: z.coerce.number().default(PostPrivacyEnum.PUBILC),
    })
    .superRefine((args, ctx) => {
      for (const tag of args.tags as string[]) {
        if (!Types.ObjectId.isValid(tag)) {
          ctx.addIssue({
            code: "custom",
            path: ["tags"],
            message: `invalid tag objectID ${tag}`,
          });
        }
      }

      const uniqueTags = [...new Set(args.tags)];

      if (uniqueTags.length != args.tags?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["tags"],
          message: "duplicated values",
        });
      }
    }),

  params: z.object({
    postId: commonValidationFields.id,
  }),
};

export const reactPostSchema = {
  query: z.object({
    react: z.coerce.number(),
  }),
};
