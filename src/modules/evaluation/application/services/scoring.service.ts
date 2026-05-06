import type {
  CalculatedResult,
  EvaluationTemplate,
  SubmissionResponse,
  TopicResult,
} from "../../domain/types";
import { ValidationError } from "../../domain/errors";

export function calculateSubmissionScores(
  responses: SubmissionResponse[],
  template: EvaluationTemplate
): CalculatedResult {
  const topicBreakdown: TopicResult[] = [];

  for (const response of responses) {
    const mainTopic = template.mainTopics.find(
      (topic) =>
        topic.key === response.mainTopicKey ||
        (response.mainTopicId && String(topic.id) === response.mainTopicId)
    );
    if (!mainTopic) {
      throw new ValidationError("Main topic not found for score calculation");
    }

    const subTopic = mainTopic.subTopics.find(
      (topic) =>
        topic.key === response.subTopicKey ||
        (response.subTopicId && String(topic.id) === response.subTopicId)
    );
    if (!subTopic) {
      throw new ValidationError("Sub topic not found for score calculation");
    }

    const maxScore = Math.max(...template.scoreOptions.map((score) => score.value));
    if (!Number.isFinite(maxScore) || maxScore <= 0) {
      throw new ValidationError("Invalid template score scale");
    }

    const subTopicFinalScore =
      (response.selectedScore / maxScore) * subTopic.weight * mainTopic.weight * 0.01;

    topicBreakdown.push({
      mainTopicId: response.mainTopicId,
      subTopicId: response.subTopicId,
      mainTopicKey: response.mainTopicKey,
      subTopicKey: response.subTopicKey,
      score: Number(subTopicFinalScore.toFixed(6)),
    });
  }

  const totalRawScore = topicBreakdown.reduce((acc, item) => acc + item.score, 0);

  return {
    totalWeightedScore: Number(totalRawScore.toFixed(2)),
    topicBreakdown,
  };
}
