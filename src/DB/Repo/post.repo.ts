import type { ObjectId } from "mongoose";
import DBReop from "./db.repo.js";
import postModel, { type IPost } from "../Models/Post.model.js";
import type { IHUser } from "../Models/User.model.js";
import { PostPrivacyEnum } from "../../common/enums/posts.enum.js";

class PostRepo extends DBReop<IPost> {
  constructor() {
    super(postModel);
  }

  checkPostPrivacy(user: IHUser) {
    return [
      { privacy: PostPrivacyEnum.PUBILC },
      {
        createdBy: { $in: user.friends! },
        privacy: PostPrivacyEnum.FRIENDS,
      },
      { tags: { $in: [user._id] } },
      { createdBy: user._id },
    ];
  }
}

export default new PostRepo();
