import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import type { CurrentUser } from "@/modules/evaluation/application/services/auth-context.service";

export class AdminRequiredError extends Error {
  constructor() {
    super("Admin only");
    this.name = "AdminRequiredError";
  }
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser({ requireAuth: true });
  if (!user.roleIds.includes("role-admin")) {
    throw new AdminRequiredError();
  }
  return user;
}

export function isAdminError(error: unknown): boolean {
  return error instanceof AdminRequiredError;
}
