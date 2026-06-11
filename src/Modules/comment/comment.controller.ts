import { Router } from "express";
import { authentication } from "../../MIddlewares/authentication.middleware.js";
import commentService from "./comment.service.js";
import successResponse from "../../common/response/success.response.js";
import cloudFileUpload from "../../common/multer/multer.config.js";

const commentController = Router();

commentController.post(
  "/:postId",
  authentication(),
  cloudFileUpload({}).array("attachments", 5),
  async (req, res) => {
    const result = await commentService.createComment(
      req.body,
      req.user,
      req.params.postId as string,
      req.files as Express.Multer.File[],
    );
    successResponse({ res, statusCode: 201, data: result });
  },
);

commentController.post(
  "/:postId/reply/:commentId",
  authentication(),
  cloudFileUpload({}).array("attachments", 5),
  async (req, res) => {
    const result = await commentService.replyComment(
      req.body,
      req.user,
      req.params.postId as string,
      req.params.commentId as string,
      req.files as Express.Multer.File[],
    );
    successResponse({ res, statusCode: 201, data: result });
  },
);

commentController.get("/:commentId", authentication(), async (req, res) => {
  const result = await commentService.getComment(
    req.params.commentId as string,
    req.user,
  );
  successResponse({ res,  data: result });
});

export default commentController;
