import { z } from "zod";
import type { EvaluationCycleRepository, TemplateRepository } from "../repositories";
import { getCurrentUser } from "../services/auth-context.service";
import { NotFoundError } from "../../domain/errors";

const cycleInputSchema = z.object({
  name: z.string().min(1).max(200),
  mode: z.enum(["always_on", "periodic"]),
  templateId: z.string().min(1),
  periodLabel: z.string().max(200).optional(),
});

export async function createEvaluationCycleUseCase(
  input: unknown,
  cycleRepository: EvaluationCycleRepository,
  templateRepository: TemplateRepository
) {
  const payload = cycleInputSchema.parse(input);
  const template = await templateRepository.findById(payload.templateId);
  if (!template) {
    throw new NotFoundError("Template not found");
  }
  const currentUser = await getCurrentUser();
  return cycleRepository.create({
    name: payload.name,
    mode: payload.mode,
    templateId: payload.templateId,
    ...(payload.periodLabel?.trim() ? { periodLabel: payload.periodLabel.trim() } : {}),
    createdBy: currentUser.id,
    updatedBy: currentUser.id,
  });
}
