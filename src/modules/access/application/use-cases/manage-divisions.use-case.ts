import type { AccessDivision } from "../../domain/types";
import { AccessValidationError } from "../../domain/errors";
import type { IBusinessUnitRepository, IDepartmentRepository, IDivisionRepository } from "../ports";

export async function listDivisions(repo: IDivisionRepository): Promise<AccessDivision[]> {
  return repo.list();
}

export async function getDivisionDetail(
  id: string,
  divisionRepo: IDivisionRepository,
  buRepo: IBusinessUnitRepository,
  deptRepo: IDepartmentRepository
): Promise<{
  division: AccessDivision;
  businessUnit: { id: string; name: string } | null;
  departmentCount: number;
} | null> {
  const division = await divisionRepo.findById(id);
  if (!division) {
    return null;
  }
  const businessUnit = await buRepo.findById(division.buId);
  const departmentCount = await deptRepo.countByDivisionId(id);
  return { division, businessUnit, departmentCount };
}

export async function createDivision(
  input: { name: string; buId: string; id?: string },
  divisionRepo: IDivisionRepository,
  buRepo: IBusinessUnitRepository
): Promise<AccessDivision> {
  const bu = await buRepo.findById(input.buId.trim());
  if (!bu) {
    throw new AccessValidationError("Business unit not found");
  }
  return divisionRepo.create(input);
}

export async function updateDivision(
  id: string,
  patch: { name?: string; buId?: string },
  divisionRepo: IDivisionRepository,
  buRepo: IBusinessUnitRepository
): Promise<AccessDivision | null> {
  if (patch.buId !== undefined) {
    const bu = await buRepo.findById(patch.buId.trim());
    if (!bu) {
      throw new AccessValidationError("Business unit not found");
    }
  }
  return divisionRepo.update(id, patch);
}

export async function deleteDivision(
  id: string,
  divisionRepo: IDivisionRepository,
  deptRepo: IDepartmentRepository
): Promise<boolean> {
  const deptCount = await deptRepo.countByDivisionId(id);
  if (deptCount > 0) {
    throw new AccessValidationError("Remove or move departments under this division first");
  }
  return divisionRepo.delete(id);
}
