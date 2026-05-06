import type { AccessUser } from "@/modules/access/domain/types";
import type { IUserRepository } from "@/modules/access/application/ports";
import type { ISessionRepository } from "../ports";

export async function getSessionUserUseCase(
  token: string | undefined,
  sessionRepo: ISessionRepository,
  userRepo: IUserRepository
): Promise<AccessUser | null> {
  if (!token) {
    return null;
  }
  const userId = await sessionRepo.getUserId(token);
  if (!userId) {
    return null;
  }
  return userRepo.findById(userId);
}
