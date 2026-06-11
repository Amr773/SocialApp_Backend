import { GraphQLError } from "graphql";
import CustomErr from "./customer.error.js";

export function MapGQLError(err: CustomErr) {
  throw new GraphQLError(err.message || "Internalt server error", {
    extensions: {
      statusCode: err.statusCode || 500,
      cause: err.cause,
      stack: err.stack,
    },
  });
}

export class BadRequestException extends CustomErr {
  constructor(message: string = "bad request", cause?: unknown) {
    super(message, 400, cause);
  }
}

export class UnauthroizedException extends CustomErr {
  constructor(message: string = "Unauthorized", cause?: unknown) {
    super(message, 401, cause);
  }
}

export class NotFoundExpection extends CustomErr {
  constructor(message: string = "Not Found", cause?: unknown) {
    super(message, 404, cause);
  }
}

export class ConflictException extends CustomErr {
  constructor(message: string = "conflict", cause?: unknown) {
    super(message, 409, cause);
  }
}
