import type { EvaluationCycleRepository, TemplateRepository } from "../repositories";
import { activateTemplateUseCase } from "./activate-template.use-case";
import { NotFoundError } from "../../domain/errors";

export async function openEvaluationCycleUseCase(
  cycleId: string,
  cycleRepository: EvaluationCycleRepository,
  templateRepository: TemplateRepository
) {
  const cycle = await cycleRepository.findById(cycleId);
  if (!cycle) {
    throw new NotFoundError("Evaluation cycle not found");
  }
  return activateTemplateUseCase(cycle.templateId, templateRepository);
}
