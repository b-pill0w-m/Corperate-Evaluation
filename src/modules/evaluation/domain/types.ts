export type TemplateStatus = "draft" | "active" | "inactive";

export interface TemplateAudience {
  userIds: string[];
  roleIds: string[];
  buIds: string[];
  /** Departments this template is published to (users are assigned to exactly one department). */
  departmentIds: string[];
}

/** How this evaluation cycle is operated (see Evaluation Cycles admin UI). */
export type EvaluationCycleMode = "always_on" | "periodic";

export interface EvaluationCycle {
  id?: string;
  name: string;
  mode: EvaluationCycleMode;
  /** Linked template; open/close cycle calls activate/recall on this template. */
  templateId: string;
  periodLabel?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ScoreOption {
  id?: string;
  key: string;
  label: string;
  value: number;
  order: number;
}

export interface SubTopic {
  id?: string;
  key: string;
  title: string;
  description?: string;
  weight: number;
  order: number;
}

export interface MainTopic {
  id?: string;
  key: string;
  title: string;
  description?: string;
  weight: number;
  subTopics: SubTopic[];
  order: number;
}

export interface EvaluationTemplate {
  id?: string;
  name: string;
  description?: string;
  status: TemplateStatus;
  audience?: TemplateAudience;
  publishedAt?: Date;
  publishedBy?: string;
  totalScore: number;
  version: number;
  /** Shared score scale for every sub-topic in this template */
  scoreOptions: ScoreOption[];
  mainTopics: MainTopic[];
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SubmissionResponse {
  mainTopicId?: string;
  subTopicId?: string;
  mainTopicKey: string;
  subTopicKey: string;
  selectedScore: number;
  maxScoreAtSubmission: number;
  subTopicWeightAtSubmission: number;
  mainTopicWeightAtSubmission: number;
}

export interface TopicResult {
  mainTopicId?: string;
  subTopicId?: string;
  mainTopicKey: string;
  subTopicKey: string;
  score: number;
}

export interface CalculatedResult {
  totalWeightedScore: number;
  topicBreakdown: TopicResult[];
}

export interface EvaluationSubmission {
  id?: string;
  templateId: string;
  templateVersion: number;
  evaluateeId?: string;
  evaluatorId?: string;
  responses: SubmissionResponse[];
  calculated: CalculatedResult;
  submittedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
