import { ValidationError } from "../../domain/errors";
import { getSessionUserId } from "@/lib/auth/session";
import type { IUserLookup } from "../ports/IUserLookup";
import { MongooseUserLookup } from "../../infrastructure/adapters/MongooseUserLookup";
import type { AccessUser } from "@/modules/access/domain/types";

export type CurrentUser = AccessUser;

interface CurrentUserOptions {
  requireAuth?: boolean;
}

function defaultUserLookup(): IUserLookup {
  return new MongooseUserLookup();
}

export async function getCurrentUser(
  options?: CurrentUserOptions,
  userLookup: IUserLookup = defaultUserLookup()
): Promise<CurrentUser> {
  const userIdFromSession = await getSessionUserId();
  if (!userIdFromSession) {
    if (options?.requireAuth) {
      throw new ValidationError("Authentication required");
    }
    const fallback = await userLookup.findById("user-admin");
    if (!fallback) {
      throw new ValidationError("Default admin user not found");
    }
    return fallback;
  }

  const user = await userLookup.findById(userIdFromSession);
  if (!user) {
    throw new ValidationError("Authenticated user not found");
  }
  return user;
}
