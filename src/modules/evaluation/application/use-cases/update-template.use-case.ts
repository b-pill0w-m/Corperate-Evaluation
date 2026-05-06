import type { TemplateRepository } from "../repositories";
import {
  templateInputSchema,
  validateTemplateStructure,
} from "../services/validation.service";
import { getCurrentUser } from "../services/auth-context.service";
import { NotFoundError, ValidationError } from "../../domain/errors";
import type { EvaluationTemplate } from "../../domain/types";

export async function updateTemplateUseCase(
  templateId: string,
  input: unknown,
  templateRepository: TemplateRepository
) {
  const payload = templateInputSchema.partial().parse(input);
  const currentUser = await getCurrentUser({ requireAuth: true });
  if (!currentUser.roleIds.includes("role-admin")) {
    throw new ValidationError("Only admin can edit templates");
  }
  const existing = await templateRepository.findById(templateId);
  if (!existing) {
    throw new NotFoundError("Template not found");
  }
  if (existing.status === "active") {
    throw new ValidationError("Active template cannot be edited directly");
  }

  const mergedTemplate: EvaluationTemplate = {
    ...existing,
    ...payload,
    updatedBy: currentUser.id,
  };

  if (mergedTemplate.status === "active") {
    validateTemplateStructure(mergedTemplate);
  }

  const updated = await templateRepository.updateById(templateId, mergedTemplate);
  if (!updated) {
    throw new NotFoundError("Template not found after update");
  }
  return updated;
}
