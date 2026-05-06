import { model, models, Schema, type InferSchemaType } from "mongoose";

const authSessionSchema = new Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

export type AuthSessionDocument = InferSchemaType<typeof authSessionSchema> & {
  _id: string;
};

export const AuthSessionModel =
  models.AuthSession || model("AuthSession", authSessionSchema, "auth_sessions");
