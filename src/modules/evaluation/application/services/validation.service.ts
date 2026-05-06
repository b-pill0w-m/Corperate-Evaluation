import { z } from "zod";
import type {
  EvaluationSubmission,
  EvaluationTemplate,
  MainTopic,
} from "../../domain/types";
import { ValidationError } from "../../domain/errors";

const keySchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid key format");

const scoreOptionSchema = z.object({
  key: keySchema,
  label: z.string().min(1),
  value: z.number().positive(),
  order: z.number().int().nonnegative(),
});

const subTopicSchema = z.object({
  id: z.string().optional(),
  key: keySchema,
  title: z.string().min(1),
  description: z.string().optional(),
  weight: z.number().min(0).max(100),
  order: z.number().int().nonnegative(),
});

const mainTopicSchema = z.object({
  id: z.string().optional(),
  key: keySchema,
  title: z.string().min(1),
  description: z.string().optional(),
  weight: z.number().min(0).max(100),
  subTopics: z.array(subTopicSchema).min(1),
  order: z.number().int().nonnegative(),
});

export const templateInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(["draft", "active", "inactive"]).optional(),
  totalScore: z.number().positive().optional(),
  scoreOptions: z.array(scoreOptionSchema).min(1),
  mainTopics: z.array(mainTopicSchema).min(1),
});

export const submissionInputSchema = z.object({
  templateId: z.string().min(1),
  evaluateeId: z.string().optional(),
  evaluatorId: z.string().optional(),
  responses: z
    .array(
      z.object({
        mainTopicId: z.string().min(1).optional(),
        subTopicId: z.string().min(1).optional(),
        mainTopicKey: keySchema,
        subTopicKey: keySchema,
        selectedScore: z.number().positive(),
      })
    )
    .min(1),
});

function sumWeights(items: { weight: number }[]) {
  return items.reduce((acc, item) => acc + item.weight, 0);
}

function assertCloseTo100(value: number, scope: string) {
  if (Math.abs(value - 100) > 0.000001) {
    throw new ValidationError(`${scope} weight must sum to 100`);
  }
}

function assertUniqueKeys(keys: string[], scope: string) {
  const unique = new Set(keys);
  if (unique.size !== keys.length) {
    throw new ValidationError(`${scope} keys must be unique`);
  }
}

export function validateTemplateStructure(template: EvaluationTemplate) {
  templateInputSchema.parse(template);

  const mainWeight = sumWeights(template.mainTopics);
  assertCloseTo100(mainWeight, "Main topic");

  if (template.scoreOptions.length === 0) {
    throw new ValidationError("Template must define at least one score option");
  }
  const scaleMax = Math.max(...template.scoreOptions.map((s) => s.value));
  if (!Number.isFinite(scaleMax) || scaleMax <= 0) {
    throw new ValidationError("Template score options must include positive values");
  }
  assertUniqueKeys(
    template.scoreOptions.map((option) => option.key),
    "Template score option"
  );

  template.mainTopics.forEach((mainTopic: MainTopic) => {
    const subWeight = sumWeights(mainTopic.subTopics);
    assertCloseTo100(subWeight, `Sub topic in ${mainTopic.title}`);

    assertUniqueKeys(
      mainTopic.subTopics.map((subTopic) => subTopic.key),
      `Sub topic in ${mainTopic.title}`
    );
  });
  assertUniqueKeys(
    template.mainTopics.map((mainTopic) => mainTopic.key),
    "Main topic"
  );
}

export function validateSubmissionAgainstTemplate(
  submission: Pick<EvaluationSubmission, "responses">,
  template: EvaluationTemplate
) {
  const allowedScores = template.scoreOptions.map((option) => option.value);
  const allSubTopics = template.mainTopics.flatMap((mainTopic) =>
    mainTopic.subTopics.map((subTopic) => ({
      mainTopicKey: mainTopic.key,
      subTopicKey: subTopic.key,
      mainTopicId: String(mainTopic.id),
      subTopicId: String(subTopic.id),
      allowedScores,
    }))
  );

  const validPairMap = new Map(
    allSubTopics.map((item) => [`${item.mainTopicKey}:${item.subTopicKey}`, item])
  );
  const fallbackPairMap = new Map(
    allSubTopics.map((item) => [`${item.mainTopicId}:${item.subTopicId}`, item])
  );

  submission.responses.forEach((response) => {
    const key = `${response.mainTopicKey}:${response.subTopicKey}`;
    const validPair =
      validPairMap.get(key) ??
      (response.mainTopicId && response.subTopicId
        ? fallbackPairMap.get(`${response.mainTopicId}:${response.subTopicId}`)
        : undefined);
    if (!validPair) {
      throw new ValidationError("Submission contains unknown topic mapping");
    }
    if (!validPair.allowedScores.includes(response.selectedScore)) {
      throw new ValidationError("Submission selected score not in allowed options");
    }
  });
}
