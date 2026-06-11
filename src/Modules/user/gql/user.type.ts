import {
  GraphQLBoolean,
  GraphQLEnumType,
  GraphQLID,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import {
  GenderEnum,
  ProviderEnum,
  RoleEnum,
} from "../../../common/enums/user.enums.js";

export const UserProfileType = new GraphQLObjectType({
  name: "UserType",
  fields: {
    _id: { type: new GraphQLNonNull(GraphQLID) },
    userName: {
      type: GraphQLString,
      resolve: (parent) => {
        return parent.gender == GenderEnum.Male
          ? "Mr." + parent.userName
          : "Ms." + parent.userName;
      },
    },
    email: { type: GraphQLString },
    password: { type: GraphQLString },
    provider: {
      type: new GraphQLEnumType({
        name: "providerEnum",
        values: {
          Google: {
            value: ProviderEnum.Google,
          },
          System: {
            value: ProviderEnum.System,
          },
        },
      }),
    },
    confirmEmail: { type: GraphQLBoolean },
    profilePic: { type: GraphQLString },
    coverPics: { type: new GraphQLList(GraphQLString) },
    age: { type: GraphQLInt },
    phone: { type: GraphQLString },
    gender: {
      type: new GraphQLEnumType({
        name: "genderEnum",
        values: {
          Male: {
            value: GenderEnum.Male,
          },
          Female: {
            value: GenderEnum.Female,
          },
        },
      }),
    },
    friends: { type: new GraphQLList(GraphQLString) },
    role: {
      type: new GraphQLEnumType({
        name: "roleEnum",
        values: {
          Admin: {
            value: RoleEnum.Admin,
          },
          User: {
            value: RoleEnum.User,
          },
        },
      }),
    },
    changeCreditTime: { type: GraphQLString },
    deletedAt: { type: GraphQLString },
  },
});
