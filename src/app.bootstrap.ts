import express from "express";
import authController from "./Modules/auth/auth.controller.js";
import { globalErrHandlingMiddleware } from "./MIddlewares/globalErr.middleware.js";
import { PORT } from "./config/config.service.js";
import testDBConnection from "./DB/connection.js";
import { testRedisConnection } from "./DB/Redis/redis.connection.js";
import userController from "./Modules/user/user.controller.js";
import cors from "cors";
import s3bucketService from "./common/S3Bucket/s3bucket.service.js";
import { pipeline } from "node:stream";
import { promisify } from "node:util";
import successResponse from "./common/response/success.response.js";
import postController from "./Modules/post/post.controller.js";
import commentController from "./Modules/comment/comment.controller.js";
import { createHandler } from "graphql-http/lib/use/express";
import schema from "./Modules/gql/schema.gql.js";
import { authentication } from "./MIddlewares/authentication.middleware.js";
import realtimeGateway from "./Modules/realtime/realtime.gateway.js";
import chatController from "./Modules/chat/chat.controller.js";

async function bootstrap() {
  const app: express.Express = express();
  const port = PORT;

  app.get(
    "/",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ): void => {
      res.status(200).send("Landing Page");
    },
  );

  app.use(express.json());
  app.use(cors());

  await testDBConnection();
  await testRedisConnection();

  app.use("/auth", authController);
  app.use("/user", userController);
  app.use("/post", postController);
  app.use("/comment", commentController);
  app.use("/chat", chatController);

  app.get("/upload/*path", async (req, res, next) => {
    const { path } = req.params;
    const { filename, download } = req.query;

    const Key = req.params.path.join("/");

    const result = await s3bucketService.getFile(Key);

    const pipelinePromise = promisify(pipeline);

    if (download == "true") {
      res.setHeader(
        "content-disposition",
        `attachment; filename=${filename || path[path.length - 1]}`,
      );
    }

    await pipelinePromise(result.Body as NodeJS.ReadableStream, res);
  });

  app.all(
    "/graphql",
    authentication(),
    createHandler({
      schema: schema,
      context: (req) => ({
        user: req.raw.user,
        tokenPayload: req.raw.tokenPayload,
      }),
    }),
  );

  app.get("/pre-signed-upload/*path", async (req, res, next) => {
    const { path } = req.params;
    const { filename, download } = req.query;

    const Key = req.params.path.join("/");

    const result = await s3bucketService.createPreSignedGetFile({
      Key,
      filename: (filename as string) || (path[path.length - 1] as string),
      download: download as string,
    });

    return successResponse({ res, msg: "done", data: result });

    //   const pipelinePromise = promisify(pipeline);

    //   if (download == "true") {
    //     res.setHeader(
    //       "content-disposition",
    //       `attachment; filename=${filename || path[path.length - 1]}`,
    //     );
    //   }

    //   await pipelinePromise(result.Body as NodeJS.ReadableStream, res);
  });

  app.use(
    "/*d",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ): void => {
      res.status(404).json({ msg: "invalid URL or METHOD" });
    },
  );

  app.use(globalErrHandlingMiddleware);

  const server = app.listen(PORT, () => {
    console.log(`app listen on port ${PORT}`);
  });

  realtimeGateway.initializeIo(server);
}

export default bootstrap;
