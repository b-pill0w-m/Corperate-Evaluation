import type { EvaluationCycleRepository, TemplateRepository } from "../repositories";
import { recallTemplateUseCase } from "./recall-template.use-case";
import { NotFoundError } from "../../domain/errors";

export async function closeEvaluationCycleUseCase(
  cycleId: string,
  cycleRepository: EvaluationCycleRepository,
  templateRepository: TemplateRepository
) {
  const cycle = await cycleRepository.findById(cycleId);
  if (!cycle) {
    throw new NotFoundError("Evaluation cycle not found");
  }
  return recallTemplateUseCase(cycle.templateId, templateRepository);
}
