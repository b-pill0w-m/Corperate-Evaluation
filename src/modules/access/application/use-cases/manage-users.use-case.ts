import type { AccessUser } from "../../domain/types";
import { AccessValidationError } from "../../domain/errors";
import type { IDepartmentRepository, IJobLevelRepository, IPositionRepository, IUserRepository } from "../ports";

/** Default role assigned based on position when explicit roleIds are not provided. */
const DEFAULT_ROLE_BY_POSITION: Record<string, string> = {
  "pos-director": "role-manager",
  "pos-manager": "role-manager",
  "pos-staff": "role-employee",
};

export function resolveRoleIds(positionId: string, explicit?: string[]): string[] {
  if (explicit && explicit.length > 0) {
    return explicit;
  }
  return [DEFAULT_ROLE_BY_POSITION[positionId] ?? "role-employee"];
}

export async function listUsers(repo: IUserRepository): Promise<AccessUser[]> {
  return repo.list();
}

export async function getUserById(id: string, repo: IUserRepository): Promise<AccessUser | null> {
  return repo.findById(id);
}

export async function getUserByEmail(
  email: string,
  repo: IUserRepository
): Promise<AccessUser | null> {
  return repo.findByEmail(email);
}

export async function createUser(
  input: {
    id?: string;
    name: string;
    email: string;
    roleIds?: string[];
    positionId: string;
    departmentId: string;
    jobLevelId: string;
  },
  userRepo: IUserRepository,
  deptRepo: IDepartmentRepository,
  posRepo: IPositionRepository,
  jlRepo: IJobLevelRepository
): Promise<AccessUser> {
  const dept = await deptRepo.findById(input.departmentId);
  if (!dept) {
    throw new AccessValidationError("Department not found");
  }
  const pos = await posRepo.findById(input.positionId);
  if (!pos) {
    throw new AccessValidationError("Position not found");
  }
  const jl = await jlRepo.findById(input.jobLevelId);
  if (!jl) {
    throw new AccessValidationError("Job level not found");
  }
  return userRepo.create({
    ...input,
    roleIds: resolveRoleIds(input.positionId, input.roleIds),
  });
}

export async function updateUser(
  id: string,
  patch: {
    name?: string;
    email?: string;
    roleIds?: string[];
    positionId?: string | null;
    departmentId?: string | null;
    jobLevelId?: string | null;
  },
  userRepo: IUserRepository,
  deptRepo: IDepartmentRepository,
  jlRepo: IJobLevelRepository
): Promise<AccessUser | null> {
  if (patch.departmentId != null) {
    const dept = await deptRepo.findById(patch.departmentId);
    if (!dept) {
      throw new AccessValidationError("Department not found");
    }
  }
  if (patch.jobLevelId != null) {
    const jl = await jlRepo.findById(patch.jobLevelId);
    if (!jl) {
      throw new AccessValidationError("Job level not found");
    }
  }
  return userRepo.update(id, patch);
}

export async function deleteUser(id: string, repo: IUserRepository): Promise<boolean> {
  return repo.delete(id);
}
