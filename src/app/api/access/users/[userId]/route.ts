import { NextRequest } from "next/server";
import { z } from "zod";
import {
  deleteUser,
  updateUser,
} from "@/modules/access/application/use-cases/manage-users.use-case";
import {
  MongooseDepartmentRepository,
  MongooseJobLevelRepository,
  MongooseUserRepository,
} from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";
import { isAdminError, requireAdmin } from "@/lib/access/require-admin";

const userPatchSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  roleIds: z.array(z.string()).min(1).optional(),
  positionId: z.union([z.string().min(1), z.null()]).optional(),
  departmentId: z.union([z.string().min(1), z.null()]).optional(),
  jobLevelId: z.union([z.string().min(1), z.null()]).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await requireAdmin();
    const { userId } = await context.params;
    const payload = userPatchSchema.parse(await request.json());
    const updated = await updateUser(
      userId,
      payload,
      new MongooseUserRepository(),
      new MongooseDepartmentRepository(),
      new MongooseJobLevelRepository()
    );
    if (!updated) {
      return Response.json({ error: "User not found" }, { status: 404 });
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
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await requireAdmin();
    const { userId } = await context.params;
    const deleted = await deleteUser(userId, new MongooseUserRepository());
    if (!deleted) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    return ok({ deleted: true });
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}

