import { model, models, Schema, type InferSchemaType } from "mongoose";

const scoreOptionSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    value: { type: Number, required: true, min: 0 },
    order: { type: Number, required: true, min: 0 },
  },
  { _id: true, id: false }
);

const subTopicSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    weight: { type: Number, required: true, min: 0, max: 100 },
    order: { type: Number, required: true, min: 0 },
  },
  { _id: true, id: false }
);

const mainTopicSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    weight: { type: Number, required: true, min: 0, max: 100 },
    subTopics: { type: [subTopicSchema], default: [] },
    order: { type: Number, required: true, min: 0 },
  },
  { _id: true, id: false }
);

const evaluationTemplateSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String },
    status: {
      type: String,
      enum: ["draft", "active", "inactive"],
      default: "draft",
      required: true,
    },
    totalScore: { type: Number, required: true, default: 100, min: 1 },
    version: { type: Number, required: true, default: 1, min: 1 },
    audience: {
      userIds: { type: [String], default: [] },
      roleIds: { type: [String], default: [] },
      buIds: { type: [String], default: [] },
      departmentIds: { type: [String], default: [] },
    },
    publishedAt: { type: Date },
    publishedBy: { type: String },
    scoreOptions: { type: [scoreOptionSchema], default: [] },
    mainTopics: { type: [mainTopicSchema], default: [] },
    createdBy: { type: String },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

export type EvaluationTemplateDocument = InferSchemaType<
  typeof evaluationTemplateSchema
> & { _id: string };

export const EvaluationTemplateModel =
  models.EvaluationTemplate ||
  model("EvaluationTemplate", evaluationTemplateSchema, "evaluation_templates");
