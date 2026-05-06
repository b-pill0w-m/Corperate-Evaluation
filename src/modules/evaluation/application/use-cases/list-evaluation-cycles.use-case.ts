import type { EvaluationCycleRepository } from "../repositories";

export async function listEvaluationCyclesUseCase(
  cycleRepository: EvaluationCycleRepository
) {
  return cycleRepository.list();
}
