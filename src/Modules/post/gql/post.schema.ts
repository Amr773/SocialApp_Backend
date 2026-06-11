import { reactPostArgs } from "./post.args.js";
import postReslovers from "./post.reslovers.js";
import { reactPostType } from "./post.type.js";




class PostSchema{

  postMutations(){
    return {
      reactPost:{
        type:reactPostType,
        args:reactPostArgs,
        resolve:postReslovers.reactPost
      }
    }
  }

}


export default new PostSchema()