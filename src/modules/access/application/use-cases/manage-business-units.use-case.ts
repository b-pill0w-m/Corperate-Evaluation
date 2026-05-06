import type { AccessBusinessUnit } from "../../domain/types";
import { AccessValidationError } from "../../domain/errors";
import type { IBusinessUnitRepository, IDivisionRepository } from "../ports";

export async function listBusinessUnits(
  repo: IBusinessUnitRepository
): Promise<AccessBusinessUnit[]> {
  return repo.list();
}

export async function getBusinessUnitDetail(
  id: string,
  repo: IBusinessUnitRepository
): Promise<AccessBusinessUnit | null> {
  return repo.findById(id);
}

export async function createBusinessUnit(
  input: { name: string; id?: string },
  repo: IBusinessUnitRepository
): Promise<AccessBusinessUnit> {
  if (!input.name.trim()) {
    throw new AccessValidationError("Business unit name is required");
  }
  return repo.create(input);
}

export async function updateBusinessUnit(
  id: string,
  patch: { name: string },
  repo: IBusinessUnitRepository
): Promise<AccessBusinessUnit | null> {
  if (!patch.name.trim()) {
    throw new AccessValidationError("Business unit name is required");
  }
  return repo.update(id, patch);
}

export async function deleteBusinessUnit(
  id: string,
  buRepo: IBusinessUnitRepository,
  divisionRepo: IDivisionRepository
): Promise<boolean> {
  const divisions = await divisionRepo.findByBuId(id);
  if (divisions.length > 0) {
    throw new AccessValidationError("Remove or move divisions under this business unit first");
  }
  return buRepo.delete(id);
}
