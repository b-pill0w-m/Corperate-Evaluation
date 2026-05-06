import type { AccessPosition } from "../../domain/types";
import type { IPositionRepository } from "../ports";

export async function listPositions(repo: IPositionRepository): Promise<AccessPosition[]> {
  return repo.list();
}

export async function createPosition(
  input: { name: string; id?: string },
  repo: IPositionRepository
): Promise<AccessPosition> {
  return repo.create(input);
}

export async function updatePosition(
  id: string,
  patch: { name: string },
  repo: IPositionRepository
): Promise<AccessPosition | null> {
  return repo.update(id, patch);
}

export async function deletePosition(id: string, repo: IPositionRepository): Promise<boolean> {
  return repo.delete(id);
}
