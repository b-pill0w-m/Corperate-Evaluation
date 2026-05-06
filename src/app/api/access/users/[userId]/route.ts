import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import {
  deleteAccessUser,
  updateAccessUser,
} from "@/modules/evaluation/infrastructure/repositories/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const userPatchSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  roleIds: z.array(z.string()).min(1).optional(),
  positionId: z.union([z.string().min(1), z.null()]).optional(),
  departmentId: z.union([z.string().min(1), z.null()]).optional(),
  jobLevelId: z.union([z.string().min(1), z.null()]).optional(),
});

async function assertAdmin() {
  const currentUser = await getCurrentUser({ requireAuth: true });
  if (!currentUser.roleIds.includes("role-admin")) {
    throw new Error("Admin only");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await assertAdmin();
    const { userId } = await context.params;
    const payload = userPatchSchema.parse(await request.json());
    const updated = await updateAccessUser(userId, payload);
    if (!updated) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    return ok(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "Admin only") {
      return Response.json({ error: error.message }, { status: 403 });
    }
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await assertAdmin();
    const { userId } = await context.params;
    const deleted = await deleteAccessUser(userId);
    if (!deleted) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    return ok({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Admin only") {
      return Response.json({ error: error.message }, { status: 403 });
    }
    return errorResponse(error);
  }
}
