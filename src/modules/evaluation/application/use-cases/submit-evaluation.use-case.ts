import type { SubmissionRepository, TemplateRepository } from "../repositories";
import { submissionInputSchema } from "../services/validation.service";
import { NotFoundError, ValidationError } from "../../domain/errors";
import { calculateSubmissionScores } from "../services/scoring.service";
import { validateSubmissionAgainstTemplate } from "../services/validation.service";
import { getCurrentUser } from "../services/auth-context.service";
import type { EvaluationTemplate } from "../../domain/types";
import type { IAudienceChecker } from "../ports/IAudienceChecker";

async function canUserAccessTemplate(
  template: EvaluationTemplate,
  currentUser: Awaited<ReturnType<typeof getCurrentUser>>,
  audienceChecker: IAudienceChecker
): Promise<boolean> {
  const audience = template.audience;
  if (!audience) {
    return false;
  }
  if (audience.userIds.includes(currentUser.id)) {
    return true;
  }
  if (
    audience.roleIds.length > 0 &&
    currentUser.roleIds.some((roleId) => audience.roleIds.includes(roleId))
  ) {
    return true;
  }
  if (audience.buIds.length > 0 || audience.departmentIds.length > 0) {
    return audienceChecker.userMatchesAudience(currentUser.id, audience);
  }
  return false;
}

export async function submitEvaluationUseCase(
  input: unknown,
  templateRepository: TemplateRepository,
  submissionRepository: SubmissionRepository,
  audienceChecker: IAudienceChecker
) {
  const payload = submissionInputSchema.parse(input);
  const currentUser = await getCurrentUser({ requireAuth: true });

  const template = await templateRepository.findById(payload.templateId);
  if (!template) {
    throw new NotFoundError("Template not found");
  }
  if (template.status !== "active") {
    throw new ValidationError("Only active template can receive submissions");
  }
  if (!(await canUserAccessTemplate(template, currentUser, audienceChecker))) {
    throw new ValidationError(
      "You are not allowed to submit this template. Contact your admin."
    );
  }

  const hydratedResponses = payload.responses.map((response) => {
    const mainTopic = template.mainTopics.find(
      (topic) =>
        topic.key === response.mainTopicKey ||
        (response.mainTopicId && String(topic.id) === response.mainTopicId)
    );
    const subTopic = mainTopic?.subTopics.find(
      (topic) =>
        topic.key === response.subTopicKey ||
        (response.subTopicId && String(topic.id) === response.subTopicId)
    );
    const maxScore =
      template.scoreOptions.length > 0
        ? Math.max(...template.scoreOptions.map((option) => option.value))
        : 0;

    return {
      ...response,
      mainTopicId: response.mainTopicId ?? mainTopic?.id,
      subTopicId: response.subTopicId ?? subTopic?.id,
      mainTopicKey: response.mainTopicKey,
      subTopicKey: response.subTopicKey,
      maxScoreAtSubmission: maxScore,
      subTopicWeightAtSubmission: subTopic?.weight ?? 0,
      mainTopicWeightAtSubmission: mainTopic?.weight ?? 0,
    };
  });

  validateSubmissionAgainstTemplate({ responses: hydratedResponses }, template);

  const calculated = calculateSubmissionScores(hydratedResponses, template);

  return submissionRepository.create({
    templateId: payload.templateId,
    templateVersion: template.version,
    evaluateeId: payload.evaluateeId,
    evaluatorId: payload.evaluatorId ?? currentUser.id,
    responses: hydratedResponses,
    calculated,
    submittedAt: new Date(),
  });
}
