import type { SubmissionRepository } from "../repositories";

export async function listSubmissionsUseCase(
  templateId: string | undefined,
  submissionRepository: SubmissionRepository
) {
  return submissionRepository.listByTemplateId(templateId);
}
