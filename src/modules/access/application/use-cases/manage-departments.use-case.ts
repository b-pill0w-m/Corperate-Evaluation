import type { AccessDepartment } from "../../domain/types";
import { AccessValidationError } from "../../domain/errors";
import type { IDepartmentRepository, IDivisionRepository, IUserRepository } from "../ports";

export async function listDepartments(repo: IDepartmentRepository): Promise<AccessDepartment[]> {
  return repo.list();
}

export async function getDepartmentDetail(
  id: string,
  deptRepo: IDepartmentRepository,
  divisionRepo: IDivisionRepository
): Promise<{
  department: AccessDepartment;
  businessUnit: { id: string; name: string } | null;
} | null> {
  const department = await deptRepo.findById(id);
  if (!department) {
    return null;
  }
  const division = await divisionRepo.findById(department.divisionId);
  const buId = division?.buId ?? department.buId;
  return {
    department,
    businessUnit: buId ? { id: buId, name: division?.name ?? buId } : null,
  };
}

export async function createDepartment(
  input: { name: string; divisionId: string; id?: string },
  deptRepo: IDepartmentRepository,
  divisionRepo: IDivisionRepository
): Promise<AccessDepartment> {
  const division = await divisionRepo.findById(input.divisionId.trim());
  if (!division) {
    throw new AccessValidationError("Division not found");
  }
  return deptRepo.create(input);
}

export async function updateDepartment(
  id: string,
  patch: { name?: string; divisionId?: string },
  deptRepo: IDepartmentRepository,
  divisionRepo: IDivisionRepository
): Promise<AccessDepartment | null> {
  if (patch.divisionId !== undefined) {
    const division = await divisionRepo.findById(patch.divisionId.trim());
    if (!division) {
      throw new AccessValidationError("Division not found");
    }
  }
  return deptRepo.update(id, patch);
}

export async function deleteDepartment(
  id: string,
  deptRepo: IDepartmentRepository,
  userRepo: IUserRepository
): Promise<boolean> {
  const userCount = await userRepo.countByDepartmentId(id);
  if (userCount > 0) {
    throw new AccessValidationError("Reassign users before deleting this department");
  }
  return deptRepo.delete(id);
}
