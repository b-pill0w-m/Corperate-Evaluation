import type { TemplateRepository } from "../repositories";
import { NotFoundError } from "../../domain/errors";

export async function getTemplateUseCase(
  templateId: string,
  templateRepository: TemplateRepository
) {
  const template = await templateRepository.findById(templateId);
  if (!template) {
    throw new NotFoundError("Template not found");
  }
  return template;
}
