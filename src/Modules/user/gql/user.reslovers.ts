import { RoleEnum } from "../../../common/enums/user.enums.js";
import userRepo from "../../../DB/Repo/user.repo.js";
import authorizationGQL from "../../../MIddlewares/authorization.middleware.js";
import { validationGQL } from "../../../MIddlewares/validation.middleware.js";
import type { ContextType } from "../../gql/type.gql.js";
import { getProfilePicSchema } from "./user.gql.validation.js";

class UserResolver {
  private _userRepo = userRepo;
  userProfile = async (
    parent: any,
    args: { userId: string },
    context: ContextType,
  ) => {
    const user = await this._userRepo.findOne({});

    authorizationGQL(context.user.role, [RoleEnum.User]);
    validationGQL<{ userId: string }>(getProfilePicSchema, args);
    return context.user;
  };
}

export default new UserResolver();
