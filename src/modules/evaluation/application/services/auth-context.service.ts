import { ValidationError } from "../../domain/errors";
import { findAccessUserById } from "../../infrastructure/repositories/access-control.repository";
import { getSessionUserId } from "@/lib/auth/session";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  /** Derived from the user's department. */
  buId?: string;
  positionId?: string;
  departmentId?: string;
  jobLevelId?: string;
}

interface CurrentUserOptions {
  requireAuth?: boolean;
}

export async function getCurrentUser(options?: CurrentUserOptions): Promise<CurrentUser> {
  const userIdFromSession = await getSessionUserId();
  if (!userIdFromSession) {
    if (options?.requireAuth) {
      throw new ValidationError("Authentication required");
    }
    const fallback = await findAccessUserById("user-admin");
    if (!fallback) {
      throw new ValidationError("Default admin user not found");
    }
    return fallback;
  }

  const user = await findAccessUserById(userIdFromSession);
  if (!user) {
    throw new ValidationError("Authenticated user not found");
  }
  return user;
}
