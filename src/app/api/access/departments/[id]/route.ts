import { NextRequest } from "next/server";
import { z } from "zod";
import {
  deleteDepartment,
  getDepartmentDetail,
  updateDepartment,
} from "@/modules/access/application/use-cases/manage-departments.use-case";
import {
  MongooseDepartmentRepository,
  MongooseDivisionRepository,
  MongooseUserRepository,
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
    const detail = await getDepartmentDetail(
      id,
      new MongooseDepartmentRepository(),
      new MongooseDivisionRepository()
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
    divisionId: z.string().min(1).max(64).optional(),
  })
  .refine((p) => p.name !== undefined || p.divisionId !== undefined, {
    message: "At least one of name, divisionId is required",
  });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const payload = patchSchema.parse(await request.json());
    const updated = await updateDepartment(
      id,
      payload,
      new MongooseDepartmentRepository(),
      new MongooseDivisionRepository()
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
    const deleted = await deleteDepartment(
      id,
      new MongooseDepartmentRepository(),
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
