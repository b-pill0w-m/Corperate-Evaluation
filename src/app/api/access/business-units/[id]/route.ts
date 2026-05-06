import { NextRequest } from "next/server";
import { z } from "zod";
import {
  deleteBusinessUnit,
  updateBusinessUnit,
} from "@/modules/access/application/use-cases/manage-business-units.use-case";
import {
  MongooseBusinessUnitRepository,
  MongooseDivisionRepository,
} from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";
import { isAdminError, requireAdmin } from "@/lib/access/require-admin";

const patchSchema = z.object({
  name: z.string().min(1).max(200),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const payload = patchSchema.parse(await request.json());
    const updated = await updateBusinessUnit(id, payload, new MongooseBusinessUnitRepository());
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
    const deleted = await deleteBusinessUnit(
      id,
      new MongooseBusinessUnitRepository(),
      new MongooseDivisionRepository()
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
