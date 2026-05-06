import { model, models, Schema, type InferSchemaType, Types } from "mongoose";

const responseSchema = new Schema(
  {
    mainTopicId: { type: Types.ObjectId, required: false },
    subTopicId: { type: Types.ObjectId, required: false },
    mainTopicKey: { type: String, required: true, trim: true },
    subTopicKey: { type: String, required: true, trim: true },
    selectedScore: { type: Number, required: true, min: 0 },
    maxScoreAtSubmission: { type: Number, required: true, min: 0 },
    subTopicWeightAtSubmission: { type: Number, required: true, min: 0, max: 100 },
    mainTopicWeightAtSubmission: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const topicResultSchema = new Schema(
  {
    mainTopicId: { type: Types.ObjectId, required: false },
    subTopicId: { type: Types.ObjectId, required: false },
    mainTopicKey: { type: String, required: true, trim: true },
    subTopicKey: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const calculatedSchema = new Schema(
  {
    totalWeightedScore: { type: Number, required: true, min: 0, max: 100 },
    topicBreakdown: { type: [topicResultSchema], default: [] },
  },
  { _id: false }
);

const evaluationSubmissionSchema = new Schema(
  {
    templateId: {
      type: Types.ObjectId,
      required: true,
      ref: "EvaluationTemplate",
      index: true,
    },
    templateVersion: { type: Number, required: true, min: 1 },
    evaluateeId: { type: String, index: true },
    evaluatorId: { type: String, index: true },
    responses: { type: [responseSchema], required: true, default: [] },
    calculated: { type: calculatedSchema, required: true },
    submittedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true }
);

export type EvaluationSubmissionDocument = InferSchemaType<
  typeof evaluationSubmissionSchema
> & { _id: string };

export const EvaluationSubmissionModel =
  models.EvaluationSubmission ||
  model(
    "EvaluationSubmission",
    evaluationSubmissionSchema,
    "evaluation_submissions"
  );
