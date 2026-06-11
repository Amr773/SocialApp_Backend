import z from "zod";
import { commonValidationFields } from "../../../MIddlewares/validation.middleware.js";

export const getProfilePicSchema = z.object({
  userId: commonValidationFields.id,
});
