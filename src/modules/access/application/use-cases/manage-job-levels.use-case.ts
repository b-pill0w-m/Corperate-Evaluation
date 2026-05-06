import type { AccessJobLevel } from "../../domain/types";
import { AccessValidationError } from "../../domain/errors";
import type { IJobLevelRepository, IUserRepository } from "../ports";

export async function listJobLevels(repo: IJobLevelRepository): Promise<AccessJobLevel[]> {
  return repo.list();
}

export async function createJobLevel(
  input: { name: string; rank?: number; id?: string },
  repo: IJobLevelRepository
): Promise<AccessJobLevel> {
  return repo.create(input);
}

export async function updateJobLevel(
  id: string,
  patch: { name?: string; rank?: number },
  repo: IJobLevelRepository
): Promise<AccessJobLevel | null> {
  return repo.update(id, patch);
}

export async function deleteJobLevel(
  id: string,
  jlRepo: IJobLevelRepository,
  userRepo: IUserRepository
): Promise<boolean> {
  const count = await userRepo.countByJobLevelId(id);
  if (count > 0) {
    throw new AccessValidationError("Reassign employees before deleting this job level");
  }
  return jlRepo.delete(id);
}
