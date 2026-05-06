import type { ISessionRepository } from "../ports";

export async function logoutUseCase(
  token: string | undefined,
  sessionRepo: ISessionRepository
): Promise<void> {
  if (token) {
    await sessionRepo.delete(token);
  }
}
