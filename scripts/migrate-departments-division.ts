import { connectToDatabase } from "../src/lib/db/mongoose";
import {
  BusinessUnitModel,
  DepartmentModel,
  DivisionModel,
} from "../src/modules/evaluation/infrastructure/mongoose/schemas/access-control.schema";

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

function parseApplyFlag(argv: string[]) {
  return argv.includes("--apply");
}

async function run() {
  const apply = parseApplyFlag(process.argv.slice(2));

  await connectToDatabase();

  const buDocs = await BusinessUnitModel.find().select("_id name").lean();
  if (buDocs.length === 0) {
    throw new Error("No business units found. Cannot migrate departments -> divisions.");
  }

  const divisions = await DivisionModel.find().select("_id buId").lean();
  const divisionByBu = new Map<string, string>();
  for (const row of divisions) {
    const buId = normalizeIdLike(row.buId);
    if (buId && !divisionByBu.has(buId)) {
      divisionByBu.set(buId, String(row._id));
    }
  }

  const createDivisionOps: Array<{ id: string; name: string; buId: string }> = [];
  for (const bu of buDocs) {
    const buId = String(bu._id);
    if (!divisionByBu.has(buId)) {
      const divisionId = `div-${buId.replace(/^bu-/, "")}-default`;
      createDivisionOps.push({ id: divisionId, name: `${bu.name} Division`, buId });
      divisionByBu.set(buId, divisionId);
    }
  }

  const departments = await DepartmentModel.find().select("_id name buId divisionId").lean();
  const patchOps: Array<{
    id: string;
    set: { divisionId: string; buId?: string };
    reason: string;
  }> = [];
  for (const dep of departments) {
    const id = String(dep._id);
    const currentDivisionId = normalizeIdLike(dep.divisionId);
    const buId = normalizeIdLike(dep.buId);
    if (currentDivisionId) {
      continue;
    }
    if (!buId) {
      continue;
    }
    const resolvedDivisionId = divisionByBu.get(buId);
    if (!resolvedDivisionId) {
      continue;
    }
    patchOps.push({
      id,
      set: { divisionId: resolvedDivisionId, buId },
      reason: "missing-divisionId",
    });
  }

  console.log("=== departments -> divisions migration ===");
  console.log(`Mode: ${apply ? "APPLY" : "DRY RUN"}`);
  console.log(`Business units: ${buDocs.length}`);
  console.log(`Existing divisions: ${divisions.length}`);
  console.log(`Divisions to create: ${createDivisionOps.length}`);
  console.log(`Departments to patch: ${patchOps.length}`);

  if (createDivisionOps.length > 0) {
    console.log("\nDivisions to create:");
    for (const row of createDivisionOps) {
      console.log(`- ${row.id} (${row.name}) under ${row.buId}`);
    }
  }
  if (patchOps.length > 0) {
    console.log("\nDepartments to patch:");
    for (const row of patchOps) {
      console.log(`- ${row.id}: divisionId=${row.set.divisionId} [${row.reason}]`);
    }
  }

  if (!apply) {
    console.log("\nDry run complete. Re-run with --apply to write changes.");
    process.exit(0);
  }

  if (createDivisionOps.length > 0) {
    await DivisionModel.insertMany(
      createDivisionOps.map((row) => ({
        _id: row.id,
        name: row.name,
        buId: row.buId,
      }))
    );
  }
  if (patchOps.length > 0) {
    await DepartmentModel.bulkWrite(
      patchOps.map((op) => ({
        updateOne: {
          filter: { _id: op.id },
          update: { $set: op.set },
        },
      })),
      { ordered: false }
    );
  }

  console.log("\nMigration apply complete.");
}

run().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
