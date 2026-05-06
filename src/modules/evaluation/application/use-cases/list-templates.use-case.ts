import type { TemplateRepository } from "../repositories";

export async function listTemplatesUseCase(templateRepository: TemplateRepository) {
  return templateRepository.list();
}
