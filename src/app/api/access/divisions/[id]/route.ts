import { NextRequest } from "next/server";
import { z } from "zod";
import {
  deleteDivision,
  getDivisionDetail,
  updateDivision,
} from "@/modules/access/application/use-cases/manage-divisions.use-case";
import {
  MongooseBusinessUnitRepository,
  MongooseDepartmentRepository,
  MongooseDivisionRepository,
} from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";
import { isAdminError, requireAdmin } from "@/lib/access/require-admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const detail = await getDivisionDetail(
      id,
      new MongooseDivisionRepository(),
      new MongooseBusinessUnitRepository(),
      new MongooseDepartmentRepository()
    );
    if (!detail) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return ok(detail);
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}

const patchSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    buId: z.string().min(1).max(64).optional(),
  })
  .refine((p) => p.name !== undefined || p.buId !== undefined, {
    message: "At least one of name, buId is required",
  });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const payload = patchSchema.parse(await request.json());
    const updated = await updateDivision(
      id,
      payload,
      new MongooseDivisionRepository(),
      new MongooseBusinessUnitRepository()
    );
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
    const deleted = await deleteDivision(
      id,
      new MongooseDivisionRepository(),
      new MongooseDepartmentRepository()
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
