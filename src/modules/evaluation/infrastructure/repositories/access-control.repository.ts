import { ValidationError } from "../../domain/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  AccessUserModel,
  BusinessUnitModel,
  DepartmentModel,
  DivisionModel,
  JobLevelModel,
  PositionModel,
  RoleModel,
} from "../mongoose/schemas/access-control.schema";

export interface AccessRole {
  id: string;
  name: string;
}

export interface AccessBusinessUnit {
  id: string;
  name: string;
}

export interface AccessDivision {
  id: string;
  name: string;
  buId: string;
}

export interface AccessDepartment {
  id: string;
  name: string;
  divisionId: string;
  buId?: string;
}

export interface AccessPosition {
  id: string;
  name: string;
}

export interface AccessJobLevel {
  id: string;
  name: string;
  rank: number;
}

export interface AccessUser {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  /** Derived from department for audience / display. */
  buId?: string;
  /** Derived from department for display / filtering. */
  divisionId?: string;
  positionId?: string;
  departmentId?: string;
  jobLevelId?: string;
}

const seedRoles = [
  { _id: "role-admin", name: "Admin" },
  { _id: "role-manager", name: "Manager" },
  { _id: "role-employee", name: "Employee" },
];

const seedBusinessUnits = [
  { _id: "bu-hq", name: "Headquarters" },
  { _id: "bu-sales", name: "Sales" },
  { _id: "bu-product", name: "Product" },
];

const seedDivisions = [
  { _id: "div-hq-core", name: "HQ Core", buId: "bu-hq" },
  { _id: "div-sales-go-to-market", name: "Go-To-Market", buId: "bu-sales" },
  { _id: "div-product-engineering", name: "Engineering", buId: "bu-product" },
];

const seedDepartments = [
  {
    _id: "dept-hq-ops",
    name: "HQ Operations",
    divisionId: "div-hq-core",
    buId: "bu-hq",
  },
  {
    _id: "dept-sales-field",
    name: "Field Sales",
    divisionId: "div-sales-go-to-market",
    buId: "bu-sales",
  },
  {
    _id: "dept-product-eng",
    name: "Engineering",
    divisionId: "div-product-engineering",
    buId: "bu-product",
  },
];

const seedPositions = [
  { _id: "pos-director", name: "Director" },
  { _id: "pos-manager", name: "Manager" },
  { _id: "pos-staff", name: "Staff" },
];

const seedJobLevels = [
  { _id: "jl-l1", name: "L1 — Associate", rank: 1 },
  { _id: "jl-l2", name: "L2 — Professional", rank: 2 },
  { _id: "jl-l3", name: "L3 — Senior", rank: 3 },
  { _id: "jl-m1", name: "M1 — Manager", rank: 10 },
];

const seedUsers = [
  {
    _id: "user-admin",
    name: "System Admin",
    email: "admin@example.com",
    roleIds: ["role-admin"],
    positionId: "pos-director",
    departmentId: "dept-hq-ops",
    jobLevelId: "jl-m1",
  },
  {
    _id: "user-manager-1",
    name: "Manager One",
    email: "manager1@example.com",
    roleIds: ["role-manager"],
    positionId: "pos-manager",
    departmentId: "dept-sales-field",
    jobLevelId: "jl-m1",
  },
  {
    _id: "user-employee-1",
    name: "Employee One",
    email: "employee1@example.com",
    roleIds: ["role-employee"],
    positionId: "pos-staff",
    departmentId: "dept-product-eng",
    jobLevelId: "jl-l2",
  },
];

let seeded = false;

async function ensureSeedData() {
  if (seeded) {
    return;
  }
  await connectToDatabase();

  if ((await RoleModel.countDocuments()) === 0) {
    await RoleModel.insertMany(seedRoles);
  }
  if ((await BusinessUnitModel.countDocuments()) === 0) {
    await BusinessUnitModel.insertMany(seedBusinessUnits);
  }
  if ((await DivisionModel.countDocuments()) === 0) {
    await DivisionModel.insertMany(seedDivisions);
  }
  if ((await DepartmentModel.countDocuments()) === 0) {
    await DepartmentModel.insertMany(seedDepartments);
  }
  if ((await PositionModel.countDocuments()) === 0) {
    await PositionModel.insertMany(seedPositions);
  }
  if ((await JobLevelModel.countDocuments()) === 0) {
    await JobLevelModel.insertMany(seedJobLevels);
  }
  if ((await AccessUserModel.countDocuments()) === 0) {
    await AccessUserModel.insertMany(seedUsers);
  }

  seeded = true;
}

function mapNameDoc(doc: { _id: string; name: string }) {
  return { id: String(doc._id), name: doc.name };
}

function normalizeIdLike(value: unknown): string | undefined {
  if (value == null) {
    return undefined;
  }
  const normalized = String(value).trim();
  if (!normalized || normalized === "undefined" || normalized === "null") {
    return undefined;
  }
  return normalized;
}

function mapDivisionDoc(doc: { _id: string; name: string; buId: string }): AccessDivision {
  return {
    id: String(doc._id),
    name: doc.name?.trim() || "Unnamed division",
    buId: String(doc.buId),
  };
}

function mapDepartmentDoc(doc: {
  _id: string;
  name: string;
  divisionId?: string;
  buId?: string;
}): AccessDepartment {
  return {
    id: String(doc._id),
    name: doc.name?.trim() || "Unnamed department",
    divisionId: normalizeIdLike(doc.divisionId) ?? "unassigned-division",
    buId: normalizeIdLike(doc.buId),
  };
}

function userFromDoc(doc: {
  _id: string;
  name: string;
  email: string;
  roleIds?: string[];
  positionId?: string;
  departmentId?: string;
  jobLevelId?: string;
}): AccessUser {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    roleIds: doc.roleIds ?? [],
    positionId: doc.positionId,
    departmentId: doc.departmentId,
    jobLevelId: doc.jobLevelId,
  };
}

function mapJobLevelDoc(doc: { _id: string; name: string; rank?: number }): AccessJobLevel {
  return {
    id: String(doc._id),
    name: doc.name,
    rank: doc.rank ?? 0,
  };
}

async function enrichUsersWithBuFromDepartment(users: AccessUser[]): Promise<AccessUser[]> {
  const deptIds = [...new Set(users.map((u) => u.departmentId).filter(Boolean))] as string[];
  if (deptIds.length === 0) {
    return users;
  }
  const depts = await DepartmentModel.find({ _id: { $in: deptIds } })
    .select("_id buId divisionId")
    .lean();
  const divisionIds = [
    ...new Set(depts.map((d) => normalizeIdLike(d.divisionId)).filter(Boolean)),
  ] as string[];
  const divisions =
    divisionIds.length > 0
      ? await DivisionModel.find({ _id: { $in: divisionIds } }).select("_id buId").lean()
      : [];
  const buByDivision = new Map(
    divisions
      .map((d) => [String(d._id), normalizeIdLike(d.buId)] as const)
      .filter((entry): entry is readonly [string, string] => Boolean(entry[1]))
  );
  const metadataByDept = new Map(
    depts.map((d) => {
      const divisionId = normalizeIdLike(d.divisionId);
      const buId = normalizeIdLike(d.buId) ?? (divisionId ? buByDivision.get(divisionId) : undefined);
      return [String(d._id), { divisionId, buId }] as const;
    })
  );
  return users.map((u) => ({
    ...u,
    divisionId: u.departmentId ? metadataByDept.get(u.departmentId)?.divisionId : undefined,
    buId: u.departmentId ? metadataByDept.get(u.departmentId)?.buId : undefined,
  }));
}

async function assertBusinessUnitExists(buId: string): Promise<void> {
  const exists = await BusinessUnitModel.findById(buId).lean();
  if (!exists) {
    throw new ValidationError("Business unit not found");
  }
}

export async function listAccessRoles(): Promise<AccessRole[]> {
  await ensureSeedData();
  const docs = await RoleModel.find().sort({ name: 1 }).lean();
  return docs.map((d) => mapNameDoc(d as { _id: string; name: string }));
}

export async function listAccessBusinessUnits(): Promise<AccessBusinessUnit[]> {
  await ensureSeedData();
  const docs = await BusinessUnitModel.find().sort({ name: 1 }).lean();
  return docs.map((d) => mapNameDoc(d as { _id: string; name: string }));
}

export async function listDivisions(): Promise<AccessDivision[]> {
  await ensureSeedData();
  const docs = await DivisionModel.find().sort({ buId: 1, name: 1 }).lean();
  return docs.map((d) => mapDivisionDoc(d as { _id: string; name: string; buId: string }));
}

export async function getDivisionDetail(id: string): Promise<{
  division: AccessDivision;
  businessUnit: AccessBusinessUnit | null;
  departmentCount: number;
} | null> {
  await ensureSeedData();
  const doc = await DivisionModel.findById(id).lean();
  if (!doc) {
    return null;
  }
  const division = mapDivisionDoc(doc as { _id: string; name: string; buId: string });
  const buDoc = await BusinessUnitModel.findById(division.buId).lean();
  const businessUnit = buDoc ? mapNameDoc(buDoc as { _id: string; name: string }) : null;
  const departmentCount = await DepartmentModel.countDocuments({ divisionId: id });
  return { division, businessUnit, departmentCount };
}

export async function listDepartments(): Promise<AccessDepartment[]> {
  await ensureSeedData();
  const docs = await DepartmentModel.find().sort({ divisionId: 1, name: 1 }).lean();
  const divisionIds = [
    ...new Set(docs.map((d) => normalizeIdLike(d.divisionId)).filter(Boolean)),
  ] as string[];
  const divisions =
    divisionIds.length > 0
      ? await DivisionModel.find({ _id: { $in: divisionIds } }).select("_id buId").lean()
      : [];
  const buByDivision = new Map(
    divisions
      .map((d) => [String(d._id), normalizeIdLike(d.buId)] as const)
      .filter((entry): entry is readonly [string, string] => Boolean(entry[1]))
  );
  return docs.map((d) =>
    mapDepartmentDoc({
      _id: String(d._id),
      name: d.name,
      divisionId: String(d.divisionId),
      buId: normalizeIdLike(d.buId) ?? buByDivision.get(String(d.divisionId)),
    })
  );
}

export async function getDepartmentDetail(id: string): Promise<{
  department: AccessDepartment;
  businessUnit: AccessBusinessUnit | null;
} | null> {
  await ensureSeedData();
  const doc = await DepartmentModel.findById(id).lean();
  if (!doc) {
    return null;
  }
  const department = mapDepartmentDoc(
    doc as { _id: string; name: string; divisionId: string; buId?: string }
  );
  const division = await DivisionModel.findById(department.divisionId).lean();
  const buId = division ? String(division.buId) : department.buId;
  const buDoc = buId ? await BusinessUnitModel.findById(buId).lean() : null;
  const businessUnit = buDoc
    ? mapNameDoc(buDoc as { _id: string; name: string })
    : null;
  return { department, businessUnit };
}

export async function createDepartment(input: {
  name: string;
  divisionId: string;
  id?: string;
}): Promise<AccessDepartment> {
  await ensureSeedData();
  const division = await DivisionModel.findById(input.divisionId.trim()).lean();
  if (!division) {
    throw new ValidationError("Division not found");
  }
  const _id = input.id ?? `dept-${randomId()}`;
  const created = await DepartmentModel.create({
    _id,
    name: input.name.trim(),
    divisionId: input.divisionId.trim(),
    buId: division.buId,
  });
  return mapDepartmentDoc(
    created.toObject() as {
      _id: string;
      name: string;
      divisionId: string;
      buId?: string;
    }
  );
}

export async function updateDepartment(
  id: string,
  patch: { name?: string; divisionId?: string }
): Promise<AccessDepartment | null> {
  await ensureSeedData();
  const updates: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    updates.name = patch.name.trim();
  }
  if (patch.divisionId !== undefined) {
    const division = await DivisionModel.findById(patch.divisionId.trim()).lean();
    if (!division) {
      throw new ValidationError("Division not found");
    }
    updates.divisionId = patch.divisionId.trim();
    updates.buId = division.buId;
  }
  if (Object.keys(updates).length === 0) {
    const cur = await DepartmentModel.findById(id).lean();
    return cur
      ? mapDepartmentDoc(
          cur as { _id: string; name: string; divisionId: string; buId?: string }
        )
      : null;
  }
  const doc = await DepartmentModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).lean();
  return doc
    ? mapDepartmentDoc(
        doc as { _id: string; name: string; divisionId: string; buId?: string }
      )
    : null;
}

export async function deleteDepartment(id: string): Promise<boolean> {
  await ensureSeedData();
  const assigned = await AccessUserModel.countDocuments({ departmentId: id });
  if (assigned > 0) {
    throw new ValidationError("Reassign users before deleting this department");
  }
  const result = await DepartmentModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function listAccessPositions(): Promise<AccessPosition[]> {
  await ensureSeedData();
  const docs = await PositionModel.find().sort({ name: 1 }).lean();
  return docs.map((d) => mapNameDoc(d as { _id: string; name: string }));
}

export async function createAccessRole(input: { name: string; id?: string }): Promise<AccessRole> {
  await ensureSeedData();
  const _id = input.id ?? `role-${randomId()}`;
  const created = await RoleModel.create({ _id, name: input.name.trim() });
  return mapNameDoc(created.toObject() as { _id: string; name: string });
}

export async function updateAccessRole(
  id: string,
  patch: { name: string }
): Promise<AccessRole | null> {
  await ensureSeedData();
  const doc = await RoleModel.findByIdAndUpdate(
    id,
    { name: patch.name.trim() },
    { new: true, runValidators: true }
  ).lean();
  return doc ? mapNameDoc(doc as { _id: string; name: string }) : null;
}

export async function deleteAccessRole(id: string): Promise<boolean> {
  await ensureSeedData();
  const result = await RoleModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function createAccessBusinessUnit(input: {
  name: string;
  id?: string;
}): Promise<AccessBusinessUnit> {
  await ensureSeedData();
  const _id = input.id ?? `bu-${randomId()}`;
  const created = await BusinessUnitModel.create({ _id, name: input.name.trim() });
  return mapNameDoc(created.toObject() as { _id: string; name: string });
}

export async function updateAccessBusinessUnit(
  id: string,
  patch: { name: string }
): Promise<AccessBusinessUnit | null> {
  await ensureSeedData();
  const doc = await BusinessUnitModel.findByIdAndUpdate(
    id,
    { name: patch.name.trim() },
    { new: true, runValidators: true }
  ).lean();
  return doc ? mapNameDoc(doc as { _id: string; name: string }) : null;
}

export async function deleteAccessBusinessUnit(id: string): Promise<boolean> {
  await ensureSeedData();
  const divCount = await DivisionModel.countDocuments({ buId: id });
  if (divCount > 0) {
    throw new ValidationError("Remove or move divisions under this business unit first");
  }
  const result = await BusinessUnitModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function createDivision(input: {
  name: string;
  buId: string;
  id?: string;
}): Promise<AccessDivision> {
  await ensureSeedData();
  await assertBusinessUnitExists(input.buId.trim());
  const _id = input.id ?? `div-${randomId()}`;
  const created = await DivisionModel.create({
    _id,
    name: input.name.trim(),
    buId: input.buId.trim(),
  });
  return mapDivisionDoc(created.toObject() as { _id: string; name: string; buId: string });
}

export async function updateDivision(
  id: string,
  patch: { name?: string; buId?: string }
): Promise<AccessDivision | null> {
  await ensureSeedData();
  const updates: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    updates.name = patch.name.trim();
  }
  if (patch.buId !== undefined) {
    await assertBusinessUnitExists(patch.buId.trim());
    updates.buId = patch.buId.trim();
  }
  if (Object.keys(updates).length === 0) {
    const cur = await DivisionModel.findById(id).lean();
    return cur ? mapDivisionDoc(cur as { _id: string; name: string; buId: string }) : null;
  }
  const doc = await DivisionModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).lean();
  if (!doc) {
    return null;
  }
  if (updates.buId) {
    await DepartmentModel.updateMany({ divisionId: id }, { $set: { buId: updates.buId } });
  }
  return mapDivisionDoc(doc as { _id: string; name: string; buId: string });
}

export async function deleteDivision(id: string): Promise<boolean> {
  await ensureSeedData();
  const deptCount = await DepartmentModel.countDocuments({ divisionId: id });
  if (deptCount > 0) {
    throw new ValidationError("Remove or move departments under this division first");
  }
  const result = await DivisionModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function createAccessPosition(input: {
  name: string;
  id?: string;
}): Promise<AccessPosition> {
  await ensureSeedData();
  const _id = input.id ?? `pos-${randomId()}`;
  const created = await PositionModel.create({ _id, name: input.name.trim() });
  return mapNameDoc(created.toObject() as { _id: string; name: string });
}

export async function updateAccessPosition(
  id: string,
  patch: { name: string }
): Promise<AccessPosition | null> {
  await ensureSeedData();
  const doc = await PositionModel.findByIdAndUpdate(
    id,
    { name: patch.name.trim() },
    { new: true, runValidators: true }
  ).lean();
  return doc ? mapNameDoc(doc as { _id: string; name: string }) : null;
}

export async function deleteAccessPosition(id: string): Promise<boolean> {
  await ensureSeedData();
  const result = await PositionModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function listJobLevels(): Promise<AccessJobLevel[]> {
  await ensureSeedData();
  const docs = await JobLevelModel.find().sort({ rank: 1, name: 1 }).lean();
  return docs.map((d) => mapJobLevelDoc(d as Parameters<typeof mapJobLevelDoc>[0]));
}

export async function createJobLevel(input: {
  name: string;
  rank?: number;
  id?: string;
}): Promise<AccessJobLevel> {
  await ensureSeedData();
  const _id = input.id ?? `jl-${randomId()}`;
  const created = await JobLevelModel.create({
    _id,
    name: input.name.trim(),
    rank: input.rank ?? 0,
  });
  return mapJobLevelDoc(created.toObject() as Parameters<typeof mapJobLevelDoc>[0]);
}

export async function updateJobLevel(
  id: string,
  patch: { name?: string; rank?: number }
): Promise<AccessJobLevel | null> {
  await ensureSeedData();
  const updates: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    updates.name = patch.name.trim();
  }
  if (patch.rank !== undefined) {
    updates.rank = patch.rank;
  }
  if (Object.keys(updates).length === 0) {
    const cur = await JobLevelModel.findById(id).lean();
    return cur ? mapJobLevelDoc(cur as Parameters<typeof mapJobLevelDoc>[0]) : null;
  }
  const doc = await JobLevelModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).lean();
  return doc ? mapJobLevelDoc(doc as Parameters<typeof mapJobLevelDoc>[0]) : null;
}

export async function deleteJobLevel(id: string): Promise<boolean> {
  await ensureSeedData();
  const assigned = await AccessUserModel.countDocuments({ jobLevelId: id });
  if (assigned > 0) {
    throw new ValidationError("Reassign employees before deleting this job level");
  }
  const result = await JobLevelModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function listAccessUsers(): Promise<AccessUser[]> {
  await ensureSeedData();
  const docs = await AccessUserModel.find().sort({ name: 1 }).lean();
  const users = docs.map((doc) => userFromDoc(doc as Parameters<typeof userFromDoc>[0]));
  return enrichUsersWithBuFromDepartment(users);
}

export async function findAccessUserById(id: string): Promise<AccessUser | null> {
  await ensureSeedData();
  const doc = await AccessUserModel.findById(id).lean();
  if (!doc) {
    return null;
  }
  const user = userFromDoc(doc as Parameters<typeof userFromDoc>[0]);
  const [enriched] = await enrichUsersWithBuFromDepartment([user]);
  return enriched ?? user;
}

export async function findAccessUserByEmail(email: string): Promise<AccessUser | null> {
  await ensureSeedData();
  const doc = await AccessUserModel.findOne({ email: email.toLowerCase() }).lean();
  if (!doc) {
    return null;
  }
  const user = userFromDoc(doc as Parameters<typeof userFromDoc>[0]);
  const [enriched] = await enrichUsersWithBuFromDepartment([user]);
  return enriched ?? user;
}

export async function createAccessUser(input: {
  id?: string;
  name: string;
  email: string;
  roleIds: string[];
  positionId?: string;
  departmentId?: string;
  jobLevelId?: string;
}): Promise<AccessUser> {
  await ensureSeedData();
  if (!input.departmentId) {
    throw new ValidationError("Department is required");
  }
  const dept = await DepartmentModel.findById(input.departmentId).lean();
  if (!dept) {
    throw new ValidationError("Department not found");
  }
  if (input.jobLevelId) {
    const jl = await JobLevelModel.findById(input.jobLevelId).lean();
    if (!jl) {
      throw new ValidationError("Job level not found");
    }
  }
  if (input.positionId) {
    const pos = await PositionModel.findById(input.positionId).lean();
    if (!pos) {
      throw new ValidationError("Position not found");
    }
  }
  const created = await AccessUserModel.create({
    _id: input.id ?? `user-${randomId()}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    roleIds: input.roleIds,
    positionId: input.positionId,
    departmentId: input.departmentId,
    jobLevelId: input.jobLevelId,
  });
  const user = userFromDoc(created.toObject() as Parameters<typeof userFromDoc>[0]);
  const [enriched] = await enrichUsersWithBuFromDepartment([user]);
  return enriched ?? user;
}

export async function updateAccessUser(
  id: string,
  patch: {
    name?: string;
    email?: string;
    roleIds?: string[];
    positionId?: string | null;
    departmentId?: string | null;
    jobLevelId?: string | null;
  }
): Promise<AccessUser | null> {
  await ensureSeedData();
  if (patch.departmentId !== undefined && patch.departmentId !== null) {
    const dept = await DepartmentModel.findById(patch.departmentId).lean();
    if (!dept) {
      throw new ValidationError("Department not found");
    }
  }
  if (patch.jobLevelId !== undefined && patch.jobLevelId !== null) {
    const jl = await JobLevelModel.findById(patch.jobLevelId).lean();
    if (!jl) {
      throw new ValidationError("Job level not found");
    }
  }
  const updates: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    updates.name = patch.name.trim();
  }
  if (patch.email !== undefined) {
    updates.email = patch.email.trim().toLowerCase();
  }
  if (patch.roleIds !== undefined) {
    updates.roleIds = patch.roleIds;
  }
  if (patch.positionId !== undefined) {
    updates.positionId = patch.positionId === null ? undefined : patch.positionId;
  }
  if (patch.departmentId !== undefined) {
    updates.departmentId = patch.departmentId === null ? undefined : patch.departmentId;
  }
  if (patch.jobLevelId !== undefined) {
    updates.jobLevelId = patch.jobLevelId === null ? undefined : patch.jobLevelId;
  }

  const doc = await AccessUserModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).lean();
  if (!doc) {
    return null;
  }
  const user = userFromDoc(doc as Parameters<typeof userFromDoc>[0]);
  const [enriched] = await enrichUsersWithBuFromDepartment([user]);
  return enriched ?? user;
}

export async function deleteAccessUser(id: string): Promise<boolean> {
  await ensureSeedData();
  const result = await AccessUserModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

/**
 * True if the user's department or derived BU matches template audience.
 */
export async function userMatchesEvaluationAudience(
  user: AccessUser,
  audience: { buIds: string[]; departmentIds: string[] }
): Promise<boolean> {
  if (audience.departmentIds.length > 0 && user.departmentId) {
    if (audience.departmentIds.includes(user.departmentId)) {
      return true;
    }
  }
  if (audience.buIds.length > 0) {
    const buId = user.buId;
    if (buId && audience.buIds.includes(buId)) {
      return true;
    }
    if (user.departmentId && !buId) {
      await ensureSeedData();
      const dept = await DepartmentModel.findById(user.departmentId)
        .select("buId divisionId")
        .lean();
      const bidFromDept = dept?.buId ? String(dept.buId) : undefined;
      let bid = bidFromDept;
      if (!bid && dept?.divisionId) {
        const div = await DivisionModel.findById(String(dept.divisionId)).select("buId").lean();
        bid = div?.buId ? String(div.buId) : undefined;
      }
      if (bid && audience.buIds.includes(bid)) {
        return true;
      }
    }
  }
  return false;
}

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}
