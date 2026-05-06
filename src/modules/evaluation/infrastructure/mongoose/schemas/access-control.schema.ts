import { model, models, Schema, type InferSchemaType } from "mongoose";

const roleSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
  },
  { versionKey: false }
);

const businessUnitSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
  },
  { versionKey: false }
);

const divisionSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    buId: { type: String, required: true },
  },
  { versionKey: false }
);

/** Department always belongs to one division (which belongs to one business unit). */
const departmentSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    divisionId: { type: String, required: true },
    /** Optional denormalised BU for querying; source of truth is Division.buId. */
    buId: { type: String },
  },
  { versionKey: false }
);

const positionSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
  },
  { versionKey: false }
);

const jobLevelSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    rank: { type: Number, default: 0 },
  },
  { versionKey: false }
);

const userSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    roleIds: { type: [String], default: [] },
    positionId: { type: String },
    /** Required for provisioning; BU is implied via department. */
    departmentId: { type: String },
    jobLevelId: { type: String },
  },
  { versionKey: false }
);

export type RoleDocument = InferSchemaType<typeof roleSchema> & { _id: string };
export type BusinessUnitDocument = InferSchemaType<typeof businessUnitSchema> & { _id: string };
export type DivisionDocument = InferSchemaType<typeof divisionSchema> & { _id: string };
export type DepartmentDocument = InferSchemaType<typeof departmentSchema> & { _id: string };
export type PositionDocument = InferSchemaType<typeof positionSchema> & { _id: string };
export type JobLevelDocument = InferSchemaType<typeof jobLevelSchema> & { _id: string };
export type UserDocument = InferSchemaType<typeof userSchema> & { _id: string };

export const RoleModel = models.Role || model("Role", roleSchema, "roles");
export const BusinessUnitModel =
  models.BusinessUnit ||
  model("BusinessUnit", businessUnitSchema, "business_units");
export const DivisionModel =
  models.Division || model("Division", divisionSchema, "divisions");
export const DepartmentModel =
  models.Department || model("Department", departmentSchema, "departments");
export const PositionModel =
  models.Position || model("Position", positionSchema, "positions");
export const JobLevelModel =
  models.JobLevel || model("JobLevel", jobLevelSchema, "job_levels");
export const AccessUserModel =
  models.AccessUser || model("AccessUser", userSchema, "access_users");
