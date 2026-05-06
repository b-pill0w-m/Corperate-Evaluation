import { NextRequest } from "next/server";
import { z } from "zod";
import {
  deleteJobLevel,
  updateJobLevel,
} from "@/modules/access/application/use-cases/manage-job-levels.use-case";
import {
  MongooseJobLevelRepository,
  MongooseUserRepository,
} from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";
import { isAdminError, requireAdmin } from "@/lib/access/require-admin";

const patchSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    rank: z.number().int().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "At least one field is required" });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const payload = patchSchema.parse(await request.json());
    const updated = await updateJobLevel(id, payload, new MongooseJobLevelRepository());
    if (!updated) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return ok(updated);
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const deleted = await deleteJobLevel(
      id,
      new MongooseJobLevelRepository(),
      new MongooseUserRepository()
    );
    if (!deleted) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return ok({ deleted: true });
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}
