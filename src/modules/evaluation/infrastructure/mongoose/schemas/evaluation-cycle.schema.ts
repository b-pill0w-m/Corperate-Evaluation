import { model, models, Schema, type InferSchemaType } from "mongoose";

const evaluationCycleSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    mode: {
      type: String,
      enum: ["always_on", "periodic"],
      required: true,
      index: true,
    },
    templateId: {
      type: Schema.Types.ObjectId,
      ref: "EvaluationTemplate",
      required: true,
      index: true,
    },
    periodLabel: { type: String, trim: true },
    createdBy: { type: String },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

export type EvaluationCycleDocument = InferSchemaType<typeof evaluationCycleSchema> & {
  _id: string;
};

export const EvaluationCycleModel =
  models.EvaluationCycle ||
  model("EvaluationCycle", evaluationCycleSchema, "evaluation_cycles");
