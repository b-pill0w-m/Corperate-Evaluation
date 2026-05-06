import { connectToDatabase } from "@/lib/db/mongoose";
import {
  AccessUserModel,
  BusinessUnitModel,
  DepartmentModel,
  DivisionModel,
  JobLevelModel,
  PositionModel,
  RoleModel,
} from "@/modules/evaluation/infrastructure/mongoose/schemas/access-control.schema";
import { AccessConflictError } from "../../domain/errors";
import type {
  AccessBusinessUnit,
  AccessDepartment,
  AccessDivision,
  AccessJobLevel,
  AccessPosition,
  AccessRole,
  AccessUser,
} from "../../domain/types";
import type {
  IAudienceCheckerRepository,
  IBusinessUnitRepository,
  IDepartmentRepository,
  IDivisionRepository,
  IJobLevelRepository,
  IPositionRepository,
  IRoleRepository,
  IUserRepository,
} from "../../application/ports";

// ── helpers ───────────────────────────────────────────────────────────────────

function normalizeId(value: unknown): string | undefined {
  if (value == null) return undefined;
  const s = String(value).trim();
  return s && s !== "undefined" && s !== "null" ? s : undefined;
}

function mapName(doc: { _id: string; name: string }) {
  return { id: String(doc._id), name: doc.name };
}

function mapDivision(doc: { _id: string; name: string; buId: string }): AccessDivision {
  return {
    id: String(doc._id),
    name: doc.name?.trim() || "Unnamed division",
    buId: String(doc.buId),
  };
}

function mapDepartment(doc: {
  _id: string;
  name: string;
  divisionId?: string;
  buId?: string;
}): AccessDepartment {
  return {
    id: String(doc._id),
    name: doc.name?.trim() || "Unnamed department",
    divisionId: normalizeId(doc.divisionId) ?? "unassigned-division",
    buId: normalizeId(doc.buId),
  };
}

function mapJobLevel(doc: { _id: string; name: string; rank?: number }): AccessJobLevel {
  return { id: String(doc._id), name: doc.name, rank: doc.rank ?? 0 };
}

function mapUser(doc: {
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

async function enrichUsers(users: AccessUser[]): Promise<AccessUser[]> {
  const deptIds = [...new Set(users.map((u) => u.departmentId).filter(Boolean))] as string[];
  if (deptIds.length === 0) return users;

  const depts = await DepartmentModel.find({ _id: { $in: deptIds } })
    .select("_id buId divisionId")
    .lean();

  const divisionIds = [
    ...new Set(depts.map((d) => normalizeId(d.divisionId)).filter(Boolean)),
  ] as string[];

  const divisions =
    divisionIds.length > 0
      ? await DivisionModel.find({ _id: { $in: divisionIds } }).select("_id buId").lean()
      : [];

  const buByDiv = new Map(
    divisions
      .map((d) => [String(d._id), normalizeId(d.buId)] as const)
      .filter((e): e is [string, string] => Boolean(e[1]))
  );

  const metaByDept = new Map(
    depts.map((d) => {
      const divisionId = normalizeId(d.divisionId);
      const buId = normalizeId(d.buId) ?? (divisionId ? buByDiv.get(divisionId) : undefined);
      return [String(d._id), { divisionId, buId }] as const;
    })
  );

  return users.map((u) => ({
    ...u,
    divisionId: u.departmentId ? metaByDept.get(u.departmentId)?.divisionId : undefined,
    buId: u.departmentId ? metaByDept.get(u.departmentId)?.buId : undefined,
  }));
}

function wrapDuplicateKey<T>(promise: Promise<T>): Promise<T> {
  return promise.catch((err: unknown) => {
    const e = err as { code?: number; message?: string };
    if (e?.code === 11000) {
      throw new AccessConflictError("Duplicate value already exists. Please use a different value.");
    }
    throw err;
  });
}

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

// ── BusinessUnit ──────────────────────────────────────────────────────────────

export class MongooseBusinessUnitRepository implements IBusinessUnitRepository {
  async list(): Promise<AccessBusinessUnit[]> {
    await connectToDatabase();
    const docs = await BusinessUnitModel.find().sort({ name: 1 }).lean();
    return docs.map((d) => mapName(d as { _id: string; name: string }));
  }

  async findById(id: string): Promise<AccessBusinessUnit | null> {
    await connectToDatabase();
    const doc = await BusinessUnitModel.findById(id).lean();
    return doc ? mapName(doc as { _id: string; name: string }) : null;
  }

  async create(input: { name: string; id?: string }): Promise<AccessBusinessUnit> {
    await connectToDatabase();
    const _id = input.id ?? `bu-${randomId()}`;
    const created = await wrapDuplicateKey(
      BusinessUnitModel.create({ _id, name: input.name.trim() })
    );
    return mapName(created.toObject() as { _id: string; name: string });
  }

  async update(id: string, patch: { name: string }): Promise<AccessBusinessUnit | null> {
    await connectToDatabase();
    const doc = await BusinessUnitModel.findByIdAndUpdate(
      id,
      { name: patch.name.trim() },
      { new: true, runValidators: true }
    ).lean();
    return doc ? mapName(doc as { _id: string; name: string }) : null;
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await BusinessUnitModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

// ── Division ──────────────────────────────────────────────────────────────────

export class MongooseDivisionRepository implements IDivisionRepository {
  async list(): Promise<AccessDivision[]> {
    await connectToDatabase();
    const docs = await DivisionModel.find().sort({ buId: 1, name: 1 }).lean();
    return docs.map((d) => mapDivision(d as { _id: string; name: string; buId: string }));
  }

  async findById(id: string): Promise<AccessDivision | null> {
    await connectToDatabase();
    const doc = await DivisionModel.findById(id).lean();
    return doc ? mapDivision(doc as { _id: string; name: string; buId: string }) : null;
  }

  async findByBuId(buId: string): Promise<AccessDivision[]> {
    await connectToDatabase();
    const docs = await DivisionModel.find({ buId }).lean();
    return docs.map((d) => mapDivision(d as { _id: string; name: string; buId: string }));
  }

  async create(input: { name: string; buId: string; id?: string }): Promise<AccessDivision> {
    await connectToDatabase();
    const _id = input.id ?? `div-${randomId()}`;
    const created = await wrapDuplicateKey(
      DivisionModel.create({ _id, name: input.name.trim(), buId: input.buId.trim() })
    );
    return mapDivision(created.toObject() as { _id: string; name: string; buId: string });
  }

  async update(id: string, patch: { name?: string; buId?: string }): Promise<AccessDivision | null> {
    await connectToDatabase();
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) updates.name = patch.name.trim();
    if (patch.buId !== undefined) updates.buId = patch.buId.trim();

    if (Object.keys(updates).length === 0) {
      const cur = await DivisionModel.findById(id).lean();
      return cur ? mapDivision(cur as { _id: string; name: string; buId: string }) : null;
    }

    const doc = await DivisionModel.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();
    if (!doc) return null;

    if (updates.buId) {
      await DepartmentModel.updateMany({ divisionId: id }, { $set: { buId: updates.buId } });
    }
    return mapDivision(doc as { _id: string; name: string; buId: string });
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await DivisionModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

// ── Department ────────────────────────────────────────────────────────────────

export class MongooseDepartmentRepository implements IDepartmentRepository {
  async list(): Promise<AccessDepartment[]> {
    await connectToDatabase();
    const docs = await DepartmentModel.find().sort({ divisionId: 1, name: 1 }).lean();

    const divisionIds = [
      ...new Set(docs.map((d) => normalizeId(d.divisionId)).filter(Boolean)),
    ] as string[];
    const divisions =
      divisionIds.length > 0
        ? await DivisionModel.find({ _id: { $in: divisionIds } }).select("_id buId").lean()
        : [];
    const buByDiv = new Map(
      divisions
        .map((d) => [String(d._id), normalizeId(d.buId)] as const)
        .filter((e): e is [string, string] => Boolean(e[1]))
    );

    return docs.map((d) =>
      mapDepartment({
        _id: String(d._id),
        name: d.name,
        divisionId: String(d.divisionId),
        buId: normalizeId(d.buId) ?? buByDiv.get(String(d.divisionId)),
      })
    );
  }

  async findById(id: string): Promise<AccessDepartment | null> {
    await connectToDatabase();
    const doc = await DepartmentModel.findById(id).lean();
    return doc
      ? mapDepartment(doc as { _id: string; name: string; divisionId?: string; buId?: string })
      : null;
  }

  async findByDivisionId(divisionId: string): Promise<AccessDepartment[]> {
    await connectToDatabase();
    const docs = await DepartmentModel.find({ divisionId }).lean();
    return docs.map((d) =>
      mapDepartment(d as { _id: string; name: string; divisionId?: string; buId?: string })
    );
  }

  async create(input: { name: string; divisionId: string; id?: string }): Promise<AccessDepartment> {
    await connectToDatabase();
    const division = await DivisionModel.findById(input.divisionId.trim()).lean();
    const _id = input.id ?? `dept-${randomId()}`;
    const created = await wrapDuplicateKey(
      DepartmentModel.create({
        _id,
        name: input.name.trim(),
        divisionId: input.divisionId.trim(),
        buId: division?.buId,
      })
    );
    return mapDepartment(
      created.toObject() as { _id: string; name: string; divisionId: string; buId?: string }
    );
  }

  async update(id: string, patch: { name?: string; divisionId?: string }): Promise<AccessDepartment | null> {
    await connectToDatabase();
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) updates.name = patch.name.trim();
    if (patch.divisionId !== undefined) {
      const division = await DivisionModel.findById(patch.divisionId.trim()).lean();
      updates.divisionId = patch.divisionId.trim();
      updates.buId = division?.buId;
    }

    if (Object.keys(updates).length === 0) {
      const cur = await DepartmentModel.findById(id).lean();
      return cur
        ? mapDepartment(cur as { _id: string; name: string; divisionId?: string; buId?: string })
        : null;
    }

    const doc = await DepartmentModel.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();
    return doc
      ? mapDepartment(doc as { _id: string; name: string; divisionId?: string; buId?: string })
      : null;
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await DepartmentModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  async countByDivisionId(divisionId: string): Promise<number> {
    await connectToDatabase();
    return DepartmentModel.countDocuments({ divisionId });
  }
}

// ── Role ──────────────────────────────────────────────────────────────────────

export class MongooseRoleRepository implements IRoleRepository {
  async list(): Promise<AccessRole[]> {
    await connectToDatabase();
    const docs = await RoleModel.find().sort({ name: 1 }).lean();
    return docs.map((d) => mapName(d as { _id: string; name: string }));
  }

  async findById(id: string): Promise<AccessRole | null> {
    await connectToDatabase();
    const doc = await RoleModel.findById(id).lean();
    return doc ? mapName(doc as { _id: string; name: string }) : null;
  }

  async create(input: { name: string; id?: string }): Promise<AccessRole> {
    await connectToDatabase();
    const _id = input.id ?? `role-${randomId()}`;
    const created = await wrapDuplicateKey(
      RoleModel.create({ _id, name: input.name.trim() })
    );
    return mapName(created.toObject() as { _id: string; name: string });
  }

  async update(id: string, patch: { name: string }): Promise<AccessRole | null> {
    await connectToDatabase();
    const doc = await RoleModel.findByIdAndUpdate(
      id,
      { name: patch.name.trim() },
      { new: true, runValidators: true }
    ).lean();
    return doc ? mapName(doc as { _id: string; name: string }) : null;
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await RoleModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

// ── User ──────────────────────────────────────────────────────────────────────

export class MongooseUserRepository implements IUserRepository {
  async list(): Promise<AccessUser[]> {
    await connectToDatabase();
    const docs = await AccessUserModel.find().sort({ name: 1 }).lean();
    const users = docs.map((d) => mapUser(d as Parameters<typeof mapUser>[0]));
    return enrichUsers(users);
  }

  async findById(id: string): Promise<AccessUser | null> {
    await connectToDatabase();
    const doc = await AccessUserModel.findById(id).lean();
    if (!doc) return null;
    const user = mapUser(doc as Parameters<typeof mapUser>[0]);
    const [enriched] = await enrichUsers([user]);
    return enriched ?? user;
  }

  async findByEmail(email: string): Promise<AccessUser | null> {
    await connectToDatabase();
    const doc = await AccessUserModel.findOne({ email: email.toLowerCase() }).lean();
    if (!doc) return null;
    const user = mapUser(doc as Parameters<typeof mapUser>[0]);
    const [enriched] = await enrichUsers([user]);
    return enriched ?? user;
  }

  async create(input: {
    id?: string;
    name: string;
    email: string;
    roleIds: string[];
    positionId?: string;
    departmentId?: string;
    jobLevelId?: string;
  }): Promise<AccessUser> {
    await connectToDatabase();
    const created = await wrapDuplicateKey(
      AccessUserModel.create({
        _id: input.id ?? `user-${randomId()}`,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        roleIds: input.roleIds,
        positionId: input.positionId,
        departmentId: input.departmentId,
        jobLevelId: input.jobLevelId,
      })
    );
    const user = mapUser(created.toObject() as Parameters<typeof mapUser>[0]);
    const [enriched] = await enrichUsers([user]);
    return enriched ?? user;
  }

  async update(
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
    await connectToDatabase();
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) updates.name = patch.name.trim();
    if (patch.email !== undefined) updates.email = patch.email.trim().toLowerCase();
    if (patch.roleIds !== undefined) updates.roleIds = patch.roleIds;
    if (patch.positionId !== undefined) updates.positionId = patch.positionId ?? undefined;
    if (patch.departmentId !== undefined) updates.departmentId = patch.departmentId ?? undefined;
    if (patch.jobLevelId !== undefined) updates.jobLevelId = patch.jobLevelId ?? undefined;

    const doc = await AccessUserModel.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();
    if (!doc) return null;
    const user = mapUser(doc as Parameters<typeof mapUser>[0]);
    const [enriched] = await enrichUsers([user]);
    return enriched ?? user;
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await AccessUserModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  async countByDepartmentId(departmentId: string): Promise<number> {
    await connectToDatabase();
    return AccessUserModel.countDocuments({ departmentId });
  }

  async countByJobLevelId(jobLevelId: string): Promise<number> {
    await connectToDatabase();
    return AccessUserModel.countDocuments({ jobLevelId });
  }
}

// ── Position ──────────────────────────────────────────────────────────────────

export class MongoosePositionRepository implements IPositionRepository {
  async list(): Promise<AccessPosition[]> {
    await connectToDatabase();
    const docs = await PositionModel.find().sort({ name: 1 }).lean();
    return docs.map((d) => mapName(d as { _id: string; name: string }));
  }

  async findById(id: string): Promise<AccessPosition | null> {
    await connectToDatabase();
    const doc = await PositionModel.findById(id).lean();
    return doc ? mapName(doc as { _id: string; name: string }) : null;
  }

  async create(input: { name: string; id?: string }): Promise<AccessPosition> {
    await connectToDatabase();
    const _id = input.id ?? `pos-${randomId()}`;
    const created = await wrapDuplicateKey(
      PositionModel.create({ _id, name: input.name.trim() })
    );
    return mapName(created.toObject() as { _id: string; name: string });
  }

  async update(id: string, patch: { name: string }): Promise<AccessPosition | null> {
    await connectToDatabase();
    const doc = await PositionModel.findByIdAndUpdate(
      id,
      { name: patch.name.trim() },
      { new: true, runValidators: true }
    ).lean();
    return doc ? mapName(doc as { _id: string; name: string }) : null;
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await PositionModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

// ── JobLevel ──────────────────────────────────────────────────────────────────

export class MongooseJobLevelRepository implements IJobLevelRepository {
  async list(): Promise<AccessJobLevel[]> {
    await connectToDatabase();
    const docs = await JobLevelModel.find().sort({ rank: 1, name: 1 }).lean();
    return docs.map((d) => mapJobLevel(d as Parameters<typeof mapJobLevel>[0]));
  }

  async findById(id: string): Promise<AccessJobLevel | null> {
    await connectToDatabase();
    const doc = await JobLevelModel.findById(id).lean();
    return doc ? mapJobLevel(doc as Parameters<typeof mapJobLevel>[0]) : null;
  }

  async create(input: { name: string; rank?: number; id?: string }): Promise<AccessJobLevel> {
    await connectToDatabase();
    const _id = input.id ?? `jl-${randomId()}`;
    const created = await wrapDuplicateKey(
      JobLevelModel.create({ _id, name: input.name.trim(), rank: input.rank ?? 0 })
    );
    return mapJobLevel(created.toObject() as Parameters<typeof mapJobLevel>[0]);
  }

  async update(id: string, patch: { name?: string; rank?: number }): Promise<AccessJobLevel | null> {
    await connectToDatabase();
    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) updates.name = patch.name.trim();
    if (patch.rank !== undefined) updates.rank = patch.rank;

    if (Object.keys(updates).length === 0) {
      const cur = await JobLevelModel.findById(id).lean();
      return cur ? mapJobLevel(cur as Parameters<typeof mapJobLevel>[0]) : null;
    }

    const doc = await JobLevelModel.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();
    return doc ? mapJobLevel(doc as Parameters<typeof mapJobLevel>[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    await connectToDatabase();
    const result = await JobLevelModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

// ── AudienceChecker ───────────────────────────────────────────────────────────

export class MongooseAudienceCheckerRepository implements IAudienceCheckerRepository {
  async findUserById(id: string): Promise<AccessUser | null> {
    await connectToDatabase();
    const doc = await AccessUserModel.findById(id).lean();
    if (!doc) return null;
    const user = mapUser(doc as Parameters<typeof mapUser>[0]);
    const [enriched] = await enrichUsers([user]);
    return enriched ?? user;
  }

  async findDepartmentBuChain(
    departmentId: string
  ): Promise<{ divisionId?: string; buId?: string } | null> {
    await connectToDatabase();
    const dept = await DepartmentModel.findById(departmentId)
      .select("buId divisionId")
      .lean();
    if (!dept) return null;

    const divisionId = normalizeId(dept.divisionId);
    let buId = normalizeId(dept.buId);
    if (!buId && divisionId) {
      const div = await DivisionModel.findById(divisionId).select("buId").lean();
      buId = div?.buId ? String(div.buId) : undefined;
    }
    return { divisionId, buId };
  }
}
