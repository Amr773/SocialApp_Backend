import userReslovers from "./user.reslovers.js";
import { UserProfileType } from "./user.type.js";
import { userProfileArgs } from "./user.args.js";

class UserSchemaGQL {
  userQueries() {
    return {
      getUserProfile: {
        type: UserProfileType,
        args: userProfileArgs,
        resolve: userReslovers.userProfile,
        description: "Get user profile data",
      },
    };
  }
}

export default new UserSchemaGQL();
