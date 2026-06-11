import type z from "zod";
import type {
  createPostSchema,
  findPostSchema,
  reactPostSchema,
  updatePostSchema,
} from "./comment.validation.js";

export type CreatePostDto = z.infer<typeof createPostSchema.body>;

export type FindPostDto = z.infer<typeof findPostSchema.query>;

export type UpdatePostDto = z.infer<typeof updatePostSchema.body>;

export type ReactPostDto = z.infer<typeof reactPostSchema.query>;
