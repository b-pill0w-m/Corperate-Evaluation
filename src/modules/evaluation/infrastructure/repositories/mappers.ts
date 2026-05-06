import type { Types } from "mongoose";
import type {
  EvaluationCycle,
  EvaluationSubmission,
  EvaluationTemplate,
  MainTopic,
  ScoreOption,
  SubTopic,
} from "../../domain/types";

function objectIdToString(id: Types.ObjectId | string | undefined) {
  return id ? String(id) : undefined;
}

function mapScoreOption(option: {
  _id?: Types.ObjectId | string;
  key: string;
  label: string;
  value: number;
  order: number;
}): ScoreOption {
  return {
    id: objectIdToString(option._id),
    key: option.key,
    label: option.label,
    value: option.value,
    order: option.order,
  };
}

type LegacySubTopicDoc = {
  _id?: Types.ObjectId | string;
  key: string;
  title: string;
  description?: string;
  weight: number;
  order: number;
  scoreOptions?: Array<{
    _id?: Types.ObjectId | string;
    key: string;
    label: string;
    value: number;
    order: number;
  }>;
};

function legacyScoreOptionsFromMainTopics(
  mainTopics: Array<{ subTopics?: LegacySubTopicDoc[] }>
): ScoreOption[] {
  for (const main of mainTopics) {
    for (const sub of main.subTopics ?? []) {
      if (sub.scoreOptions?.length) {
        return sub.scoreOptions.map(mapScoreOption);
      }
    }
  }
  return [];
}

function mapSubTopic(subTopic: LegacySubTopicDoc): SubTopic {
  return {
    id: objectIdToString(subTopic._id),
    key: subTopic.key,
    title: subTopic.title,
    description: subTopic.description,
    weight: subTopic.weight,
    order: subTopic.order,
  };
}

function mapMainTopic(mainTopic: {
  _id?: Types.ObjectId | string;
  key: string;
  title: string;
  description?: string;
  weight: number;
  order: number;
  subTopics: LegacySubTopicDoc[];
}): MainTopic {
  return {
    id: objectIdToString(mainTopic._id),
    key: mainTopic.key,
    title: mainTopic.title,
    description: mainTopic.description,
    weight: mainTopic.weight,
    order: mainTopic.order,
    subTopics: mainTopic.subTopics.map(mapSubTopic),
  };
}

export function mapTemplateDoc(template: {
  _id?: Types.ObjectId | string;
  name: string;
  description?: string;
  status: "draft" | "active" | "inactive";
  audience?: {
    userIds?: string[];
    roleIds?: string[];
    buIds?: string[];
    departmentIds?: string[];
  };
  publishedAt?: Date;
  publishedBy?: string;
  totalScore: number;
  version: number;
  scoreOptions?: Array<{
    _id?: Types.ObjectId | string;
    key: string;
    label: string;
    value: number;
    order: number;
  }>;
  mainTopics: Array<{
    _id?: Types.ObjectId | string;
    key: string;
    title: string;
    description?: string;
    weight: number;
    order: number;
    subTopics: LegacySubTopicDoc[];
  }>;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}): EvaluationTemplate {
  const fromRoot = (template.scoreOptions ?? []).map(mapScoreOption);
  const scoreOptions =
    fromRoot.length > 0 ? fromRoot : legacyScoreOptionsFromMainTopics(template.mainTopics);

  return {
    id: objectIdToString(template._id),
    name: template.name,
    description: template.description,
    status: template.status,
    audience: {
      userIds: template.audience?.userIds ?? [],
      roleIds: template.audience?.roleIds ?? [],
      buIds: template.audience?.buIds ?? [],
      departmentIds: template.audience?.departmentIds ?? [],
    },
    publishedAt: template.publishedAt,
    publishedBy: template.publishedBy,
    totalScore: template.totalScore,
    version: template.version,
    scoreOptions,
    mainTopics: template.mainTopics.map(mapMainTopic),
    createdBy: template.createdBy,
    updatedBy: template.updatedBy,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  };
}

export function mapEvaluationCycleDoc(doc: {
  _id?: Types.ObjectId | string;
  name: string;
  mode: string;
  templateId: Types.ObjectId | string;
  periodLabel?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}): EvaluationCycle {
  const normalizedMode = doc.mode === "always_on" ? "always_on" : "periodic";

  return {
    id: objectIdToString(doc._id),
    name: doc.name,
    mode: normalizedMode,
    templateId: String(doc.templateId),
    periodLabel: doc.periodLabel,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function mapSubmissionDoc(submission: {
  _id?: Types.ObjectId | string;
  templateId: Types.ObjectId | string;
  templateVersion: number;
  evaluateeId?: string;
  evaluatorId?: string;
  responses: Array<{
    mainTopicId?: Types.ObjectId | string;
    subTopicId?: Types.ObjectId | string;
    mainTopicKey: string;
    subTopicKey: string;
    selectedScore: number;
    maxScoreAtSubmission: number;
    subTopicWeightAtSubmission: number;
    mainTopicWeightAtSubmission: number;
  }>;
  calculated: {
    totalWeightedScore: number;
    topicBreakdown: Array<{
      mainTopicId?: Types.ObjectId | string;
      subTopicId?: Types.ObjectId | string;
      mainTopicKey: string;
      subTopicKey: string;
      score: number;
    }>;
  };
  submittedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}): EvaluationSubmission {
  return {
    id: objectIdToString(submission._id),
    templateId: String(submission.templateId),
    templateVersion: submission.templateVersion,
    evaluateeId: submission.evaluateeId,
    evaluatorId: submission.evaluatorId,
    responses: submission.responses.map((response) => ({
      mainTopicId: objectIdToString(response.mainTopicId),
      subTopicId: objectIdToString(response.subTopicId),
      mainTopicKey: response.mainTopicKey,
      subTopicKey: response.subTopicKey,
      selectedScore: response.selectedScore,
      maxScoreAtSubmission: response.maxScoreAtSubmission,
      subTopicWeightAtSubmission: response.subTopicWeightAtSubmission,
      mainTopicWeightAtSubmission: response.mainTopicWeightAtSubmission,
    })),
    calculated: {
      totalWeightedScore: submission.calculated.totalWeightedScore,
      topicBreakdown: submission.calculated.topicBreakdown.map((item) => ({
        mainTopicId: objectIdToString(item.mainTopicId),
        subTopicId: objectIdToString(item.subTopicId),
        mainTopicKey: item.mainTopicKey,
        subTopicKey: item.subTopicKey,
        score: item.score,
      })),
    },
    submittedAt: submission.submittedAt,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
  };
}
