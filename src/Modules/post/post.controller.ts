import { Router } from "express";
import successResponse from "../../common/response/success.response.js";
import cloudFileUpload from "../../common/multer/multer.config.js";
import { validation } from "../../MIddlewares/validation.middleware.js";
import {
  createPostSchema,
  findPostSchema,
  reactPostSchema,
  updatePostSchema,
} from "./post.validation.js";
import { authentication } from "../../MIddlewares/authentication.middleware.js";
import postService from "./post.service.js";
import type { ReactPostDto } from "./post.dto.js";

const postController = Router();

postController.post(
  "/",
  authentication(),
  cloudFileUpload({}).array("attachments", 5),
  validation(createPostSchema, true),
  async (req, res) => {
    const result = await postService.createPost(
      req.body,
      req.user._id,
      req.files as Express.Multer.File[],
    );
    return successResponse<any>({ res, data: result });
  },
);

postController.get(
  "/",
  validation(findPostSchema),
  authentication(),
  async (req, res) => {
    const result = await postService.findPost(req.user, req.query);
    return successResponse<any>({ res, data: result });
  },
);

postController.patch(
  "/:postId",
  authentication(),
  cloudFileUpload({}).array("attachments", 5),
  validation(updatePostSchema, true),
  async (req, res) => {
    const result = await postService.updatePost(
      req.body,
      req.params.postId as string,
      req.user._id,
      req.files as Express.Multer.File[],
    );
    return successResponse<any>({ res, data: result });
  },
);

postController.post(
  "/react-post/:id",
  authentication(),
  validation(reactPostSchema, true),
  async (req, res) => {
    const result = await postService.likeOrDislikePost(
      req.params.id as string,
      req.query.react as string,
      req.user,
    );
    return successResponse({ res, data: result });
  },
);

export default postController;
