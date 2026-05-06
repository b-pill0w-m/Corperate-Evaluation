import { connectToDatabase } from "../src/lib/db/mongoose";
import {
  BusinessUnitModel,
  DepartmentModel,
} from "../src/modules/evaluation/infrastructure/mongoose/schemas/access-control.schema";

type CandidateSource = "manual-map" | "users-legacy-buid" | "name-match" | "default-bu";

function normalizeIdLike(value: unknown): string | undefined {
  if (value == null) {
    return undefined;
  }
  const text = String(value).trim();
  if (!text || text === "undefined" || text === "null") {
    return undefined;
  }
  return text;
}

function parseFlags(argv: string[]) {
  const apply = argv.includes("--apply");
  const dryRun = !apply;
  return { apply, dryRun };
}

function parseDepartmentBuMap(raw: string | undefined): Map<string, string> {
  const result = new Map<string, string>();
  if (!raw?.trim()) {
    return result;
  }
  for (const pair of raw.split(",")) {
    const [left, right] = pair.split("->").map((s) => s?.trim());
    if (!left || !right) {
      continue;
    }
    result.set(left, right);
  }
  return result;
}

function matchBuByDepartmentName(
  departmentName: string,
  buRows: Array<{ id: string; name: string }>
): string | undefined {
  const dept = departmentName.trim().toLowerCase();
  if (!dept) {
    return undefined;
  }
  for (const bu of buRows) {
    const n = bu.name.trim().toLowerCase();
    if (n && (dept.includes(n) || n.includes(dept))) {
      return bu.id;
    }
  }
  return undefined;
}

async function run() {
  const { apply, dryRun } = parseFlags(process.argv.slice(2));
  const defaultBuId = normalizeIdLike(process.env.MIGRATION_DEFAULT_BU_ID);

  await connectToDatabase();

  const buDocs = await BusinessUnitModel.find().select("_id name").lean();
  const businessUnits = buDocs.map((b) => ({ id: String(b._id), name: b.name }));
  const buIdSet = new Set(businessUnits.map((b) => b.id));
  const buIdByNameLower = new Map(businessUnits.map((b) => [b.name.trim().toLowerCase(), b.id]));

  if (buIdSet.size === 0) {
    throw new Error("No business units found. Cannot migrate departments.buId");
  }

  const departments = await DepartmentModel.find().select("_id name buId").lean();
  const invalidDepartments = departments.filter((d) => {
    const buId = normalizeIdLike(d.buId);
    return !buId || !buIdSet.has(buId);
  });

  // Read legacy buId from raw collection docs (not schema-bound).
  const rawUsers = await DepartmentModel.db
    .collection("access_users")
    .find(
      { departmentId: { $exists: true, $ne: null } },
      { projection: { departmentId: 1, buId: 1 } }
    )
    .toArray();

  const buVotesByDepartment = new Map<string, Map<string, number>>();
  for (const row of rawUsers) {
    const departmentId = normalizeIdLike((row as { departmentId?: unknown }).departmentId);
    const buId = normalizeIdLike((row as { buId?: unknown }).buId);
    if (!departmentId || !buId || !buIdSet.has(buId)) {
      continue;
    }
    if (!buVotesByDepartment.has(departmentId)) {
      buVotesByDepartment.set(departmentId, new Map());
    }
    const votes = buVotesByDepartment.get(departmentId)!;
    votes.set(buId, (votes.get(buId) ?? 0) + 1);
  }

  const updates: Array<{
    id: string;
    name: string;
    from: string | undefined;
    to: string;
    source: CandidateSource;
  }> = [];
  const unresolved: Array<{ id: string; name: string; current?: string }> = [];
  const manualMapRaw = process.env.MIGRATION_DEPARTMENT_BU_MAP;
  const manualMap = parseDepartmentBuMap(manualMapRaw);

  for (const dep of invalidDepartments) {
    const id = String(dep._id);
    const name = dep.name?.trim() || id;
    const current = normalizeIdLike(dep.buId);

    let nextBuId: string | undefined;
    let source: CandidateSource | undefined;

    const mapped = manualMap.get(id);
    if (mapped) {
      const mappedNormalized = normalizeIdLike(mapped);
      const resolvedMapped = mappedNormalized
        ? buIdSet.has(mappedNormalized)
          ? mappedNormalized
          : buIdByNameLower.get(mappedNormalized.toLowerCase())
        : undefined;
      if (resolvedMapped) {
        nextBuId = resolvedMapped;
        source = "manual-map";
      }
    }

    const votes = buVotesByDepartment.get(id);
    if (!nextBuId && votes && votes.size > 0) {
      const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1]);
      nextBuId = ranked[0]?.[0];
      source = "users-legacy-buid";
    }

    if (!nextBuId) {
      const byName = matchBuByDepartmentName(name, businessUnits);
      if (byName) {
        nextBuId = byName;
        source = "name-match";
      }
    }

    if (!nextBuId && defaultBuId && buIdSet.has(defaultBuId)) {
      nextBuId = defaultBuId;
      source = "default-bu";
    }

    if (!nextBuId || !source) {
      unresolved.push({ id, name, current });
      continue;
    }

    updates.push({ id, name, from: current, to: nextBuId, source });
  }

  console.log("=== departments.buId migration ===");
  console.log(`Mode: ${dryRun ? "DRY RUN" : "APPLY"}`);
  console.log(`Business units: ${businessUnits.length}`);
  console.log(`Departments total: ${departments.length}`);
  console.log(`Departments with invalid buId: ${invalidDepartments.length}`);
  console.log(`Can auto-fix: ${updates.length}`);
  console.log(`Unresolved: ${unresolved.length}`);

  if (updates.length > 0) {
    console.log("\nPlanned updates:");
    for (const row of updates) {
      console.log(
        `- ${row.id} (${row.name}): ${row.from ?? "<missing>"} -> ${row.to} [${row.source}]`
      );
    }
  }

  if (unresolved.length > 0) {
    console.log("\nUnresolved departments:");
    for (const row of unresolved) {
      console.log(`- ${row.id} (${row.name}): current=${row.current ?? "<missing>"}`);
    }
    console.log(
      "\nTip: set MIGRATION_DEFAULT_BU_ID=<bu-id> to auto-assign unresolved departments."
    );
  }

  if (!apply) {
    console.log("\nDry run complete. Re-run with --apply to write changes.");
    process.exit(0);
  }

  if (updates.length > 0) {
    const bulk = updates.map((row) => ({
      updateOne: {
        filter: { _id: row.id },
        update: { $set: { buId: row.to } },
      },
    }));
    const result = await DepartmentModel.bulkWrite(bulk, { ordered: false });
    console.log(
      `\nApplied. matched=${result.matchedCount} modified=${result.modifiedCount} upserts=${result.upsertedCount}`
    );
  } else {
    console.log("\nNo updates to apply.");
  }
}

run().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});

