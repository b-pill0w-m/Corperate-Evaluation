import type { TemplateRepository } from "../repositories";
import { getCurrentUser } from "../services/auth-context.service";
import {
  templateInputSchema,
  validateTemplateStructure,
} from "../services/validation.service";
import { ValidationError } from "../../domain/errors";
import type { EvaluationTemplate } from "../../domain/types";

export async function createTemplateUseCase(
  input: unknown,
  templateRepository: TemplateRepository
): Promise<EvaluationTemplate> {
  // #region agent log
  fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
    body: JSON.stringify({
      sessionId: "b8981e",
      runId: "pre-fix",
      hypothesisId: "H1",
      location: "src/modules/evaluation/application/use-cases/create-template.use-case.ts:13",
      message: "createTemplateUseCase start",
      data: {
        inputType: typeof input,
        isObject: typeof input === "object" && input !== null,
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
  const payload = templateInputSchema.parse(input);
  // #region agent log
  fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
    body: JSON.stringify({
      sessionId: "b8981e",
      runId: "pre-fix",
      hypothesisId: "H1-H3",
      location: "src/modules/evaluation/application/use-cases/create-template.use-case.ts:30",
      message: "Template payload validated",
      data: {
        status: payload.status ?? "draft",
        mainTopicsCount: payload.mainTopics.length,
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
  const currentUser = await getCurrentUser({ requireAuth: true });
  if (!currentUser.roleIds.includes("role-admin")) {
    throw new ValidationError("Only admin can create templates");
  }

  const draftTemplate: EvaluationTemplate = {
    ...payload,
    status: payload.status ?? "draft",
    totalScore: payload.totalScore ?? 100,
    version: 1,
    createdBy: currentUser.id,
    updatedBy: currentUser.id,
  };

  if (draftTemplate.status === "active") {
    validateTemplateStructure(draftTemplate);
  }

  // #region agent log
  fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
    body: JSON.stringify({
      sessionId: "b8981e",
      runId: "pre-fix",
      hypothesisId: "H2-H3",
      location: "src/modules/evaluation/application/use-cases/create-template.use-case.ts:54",
      message: "Creating template in repository",
      data: {
        status: draftTemplate.status,
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
  return templateRepository.create(draftTemplate);
}
