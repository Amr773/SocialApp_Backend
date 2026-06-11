import type { RoleEnum } from "../common/enums/user.enums.js";
import {
  MapGQLError,
  UnauthroizedException,
} from "../common/exceptions/domin.exception.js";

function authorizationGQL(userRole: RoleEnum, endpointRoles: RoleEnum[]) {
  if (!endpointRoles.includes(userRole)) {
    MapGQLError(new UnauthroizedException("You don't have access"));
  }
}

export default authorizationGQL;
