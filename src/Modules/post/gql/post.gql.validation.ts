import z from "zod";
import { commonValidationFields } from "../../../MIddlewares/validation.middleware.js";

export const reactPostSchema = z.object({
  postId: commonValidationFields.id,
  react: z.coerce.number(),
});
