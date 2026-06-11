import DBReop from "./db.repo.js";
import type { IComment } from "../Models/Comment.model.js";
import commenttModel from "../Models/Comment.model.js";

class CommentRepo extends DBReop<IComment> {
  constructor() {
    super(commenttModel);
  }
}

export default new CommentRepo();
