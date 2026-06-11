import { Router } from "express";
import { authentication } from "../../MIddlewares/authentication.middleware.js";
import chatService from "./chat.service.js";
import successResponse from "../../common/response/success.response.js";
import cloudFileUpload from "../../common/multer/multer.config.js";
import { validation } from "../../MIddlewares/validation.middleware.js";
import {
  createGroupSchema,
  getChatSchema,
  getGroupChatSchema,
  reactMessageSchema,
  sendGroupMessageByParamsSchema,
  sendGroupMessageSchema,
  sendMessageSchema,
} from "./chat.validation.js";

const chatController = Router({ mergeParams: true });

chatController.get(
  "/",
  authentication(),
  validation(getChatSchema),
  async (req, res) => {
    const result = await chatService.getChat(
      req.params.userId as string,
      req.user,
    );
    successResponse({ res, data: result });
  },
);

chatController.post(
  "/message",
  authentication(),
  cloudFileUpload({}).array("attachments", 5),
  validation(sendMessageSchema, true),
  async (req, res) => {
    const result = await chatService.sendMessage(
      req.body,
      req.user,
      req.files as Express.Multer.File[],
    );
    successResponse({ res, statusCode: 201, data: result });
  },
);

chatController.post(
  "/react-message",
  authentication(),
  validation(reactMessageSchema),
  async (req, res) => {
    const result = await chatService.reactMessage(req.body, req.user);
    successResponse({ res, data: result });
  },
);

chatController.post(
  "/create-group",
  authentication(),
  cloudFileUpload({}).single("attachment"),
  validation(createGroupSchema),
  async (req, res) => {
    const result = await chatService.createGroup(
      req.body,
      req.file,
      req.user,
    );
    successResponse({ res, data: result });
  },
);

chatController.get(
  "/group/:groupId",
  authentication(),
  validation(getGroupChatSchema),
  async (req, res) => {
    const result = await chatService.getGroupChat(
      req.params.groupId as string,
      req.user,
    );
    successResponse({ res, data: result });
  },
);

chatController.post(
  "/group/:groupId/message",
  authentication(),
  cloudFileUpload({}).array("attachments", 5),
  validation(sendGroupMessageByParamsSchema, true),
  async (req, res) => {
    const result = await chatService.sendGroupMessage(
      { ...req.body, groupId: req.params.groupId as string },
      req.user,
      req.files as Express.Multer.File[],
    );
    successResponse({ res, statusCode: 201, data: result });
  },
);

export default chatController;
