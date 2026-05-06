import type { AccessUser } from "@/modules/access/domain/types";
import type { IUserRepository } from "@/modules/access/application/ports";
import type { ISessionRepository } from "../ports";

export interface LoginResult {
  user: AccessUser;
  token: string;
}

export async function loginUseCase(
  email: string,
  userRepo: IUserRepository,
  sessionRepo: ISessionRepository
): Promise<LoginResult | null> {
  const user = await userRepo.findByEmail(email);
  if (!user) {
    return null;
  }
  const token = await sessionRepo.create(user.id);
  return { user, token };
}
