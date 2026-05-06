import type { TemplateRepository } from "../repositories";
import { getCurrentUser } from "../services/auth-context.service";
import { NotFoundError, ValidationError } from "../../domain/errors";

export async function recallTemplateUseCase(
  templateId: string,
  templateRepository: TemplateRepository
) {
  const currentUser = await getCurrentUser({ requireAuth: true });
  if (!currentUser.roleIds.includes("role-admin")) {
    throw new ValidationError("Only admin can recall templates");
  }
  const existing = await templateRepository.findById(templateId);
  if (!existing) {
    throw new NotFoundError("Template not found");
  }
  if (existing.status !== "active") {
    throw new ValidationError("Only active templates can be recalled");
  }

  const updated = await templateRepository.updateById(templateId, {
    status: "draft",
    updatedBy: currentUser.id,
  });

  if (!updated) {
    throw new NotFoundError("Template not found after recall");
  }

  return updated;
}
