import express from "express";
import UserService from "./user.service.js";
import successResponse from "../../common/response/success.response.js";
import { validation } from "../../MIddlewares/validation.middleware.js";
import { authentication } from "../../MIddlewares/authentication.middleware.js";
import { logoutSchema, uploadProfilePicSchema } from "./user.validation.js";
import cloudFileUpload from "../../common/multer/multer.config.js";
import { StorageApproachEnum } from "../../common/enums/multer.enums.js";
import chatController from "../chat/chat.controller.js";

const userController = express.Router();

userController.use("/:userId/chat", chatController);

userController.get("/", authentication(), (req, res) => {
  const result = UserService.getUserData(req.user);
  return successResponse({ res, msg: "user found", data: result });
});

userController.post(
  "/upload-profile-pic",
  authentication(),
  cloudFileUpload({
    storageApproach: StorageApproachEnum.Memory,
  }).array("coverPics"),
  validation(uploadProfilePicSchema),
  async (req, res) => {
    const result = await UserService.uploadProfilePic(req.body, req.user);
    return successResponse({ res, msg: "done", data: result });
  },
);

userController.post(
  "/upload-cover-pics",
  authentication(),
  cloudFileUpload({
    storageApproach: StorageApproachEnum.Memory,
    fileSize: 25,
  }).array("coverPics"),
  async (req, res) => {
    const result = await UserService.uploadCoverPics(
      req.files as Express.Multer.File[],
      req.user,
    );
    return successResponse({ res, msg: "done", data: result });
  },
);

userController.post(
  "/logout",
  authentication(),
  validation(logoutSchema),
  async (req, res) => {
    const result = await UserService.logOut(
      req.user._id,
      req.tokenPayload,
      req.body.logoutOption,
    );
    return successResponse({ res, data: result });
  },
);

userController.delete("/", authentication(), async (req, res) => {
  const result = await UserService.deleteUser(req.user);
  return successResponse({ res, msg: "User Deleted" });
});

export default userController;
