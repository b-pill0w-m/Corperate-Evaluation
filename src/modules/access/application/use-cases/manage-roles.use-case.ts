import type { AccessRole } from "../../domain/types";
import type { IRoleRepository } from "../ports";

export async function listRoles(repo: IRoleRepository): Promise<AccessRole[]> {
  return repo.list();
}

export async function createRole(
  input: { name: string; id?: string },
  repo: IRoleRepository
): Promise<AccessRole> {
  return repo.create(input);
}

export async function updateRole(
  id: string,
  patch: { name: string },
  repo: IRoleRepository
): Promise<AccessRole | null> {
  return repo.update(id, patch);
}

export async function deleteRole(id: string, repo: IRoleRepository): Promise<boolean> {
  return repo.delete(id);
}
