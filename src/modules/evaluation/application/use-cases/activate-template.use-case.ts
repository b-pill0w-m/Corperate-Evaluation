import { z } from "zod";
import type { TemplateRepository } from "../repositories";
import { getCurrentUser } from "../services/auth-context.service";
import { validateTemplateStructure } from "../services/validation.service";
import { NotFoundError, ValidationError } from "../../domain/errors";
import type { TemplateAudience } from "../../domain/types";

const audienceSchema = z.object({
  userIds: z.array(z.string()).default([]),
  roleIds: z.array(z.string()).default([]),
  buIds: z.array(z.string()).default([]),
  departmentIds: z.array(z.string()).default([]),
});

function hasAnyAudience(audience: TemplateAudience) {
  return (
    audience.userIds.length > 0 ||
    audience.roleIds.length > 0 ||
    audience.buIds.length > 0 ||
    audience.departmentIds.length > 0
  );
}

export async function activateTemplateUseCase(
  templateId: string,
  templateRepository: TemplateRepository,
  rawAudience?: unknown
) {
  const currentUser = await getCurrentUser({ requireAuth: true });
  if (!currentUser.roleIds.includes("role-admin")) {
    throw new ValidationError("Only admin can publish templates");
  }
  const existing = await templateRepository.findById(templateId);
  if (!existing) {
    throw new NotFoundError("Template not found");
  }

  validateTemplateStructure(existing);

  const requestedAudience = rawAudience
    ? audienceSchema.parse(rawAudience)
    : undefined;
  const nextAudience: TemplateAudience = requestedAudience ?? {
    userIds: existing.audience?.userIds ?? [],
    roleIds: existing.audience?.roleIds ?? [],
    buIds: existing.audience?.buIds ?? [],
    departmentIds: existing.audience?.departmentIds ?? [],
  };

  if (!hasAnyAudience(nextAudience)) {
    throw new ValidationError(
      "Publish audience is required. Select at least one business unit, department, user, or role."
    );
  }

  const updated = await templateRepository.updateById(templateId, {
    status: "active",
    audience: nextAudience,
    publishedAt: new Date(),
    publishedBy: currentUser.id,
    updatedBy: currentUser.id,
  });

  if (!updated) {
    throw new NotFoundError("Template not found after activation");
  }

  return updated;
}
