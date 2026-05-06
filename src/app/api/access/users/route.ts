import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createAccessUser,
  listAccessUsers,
} from "@/modules/evaluation/infrastructure/repositories/access-control.repository";
import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

/** Default app role from seeded position ids when the client omits `roleIds`. */
const DEFAULT_ROLE_ID_BY_POSITION: Record<string, string> = {
  "pos-director": "role-manager",
  "pos-manager": "role-manager",
  "pos-staff": "role-employee",
};

function resolveRoleIdsForCreate(positionId: string, explicit?: string[]): string[] {
  if (explicit && explicit.length > 0) {
    return explicit;
  }
  const roleId = DEFAULT_ROLE_ID_BY_POSITION[positionId];
  return [roleId ?? "role-employee"];
}

export async function GET() {
  try {
    const currentUser = await getCurrentUser({ requireAuth: true });
    if (!currentUser.roleIds.includes("role-admin")) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return ok(await listAccessUsers());
  } catch (error) {
    return errorResponse(error);
  }
}

const userInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  roleIds: z.array(z.string()).optional(),
  positionId: z.string().min(1),
  departmentId: z.string().min(1),
  jobLevelId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser({ requireAuth: true });
    if (!currentUser.roleIds.includes("role-admin")) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    const payload = userInputSchema.parse(await request.json());
    const { roleIds: explicitRoleIds, ...rest } = payload;
    return ok(
      await createAccessUser({
        ...rest,
        roleIds: resolveRoleIdsForCreate(payload.positionId, explicitRoleIds),
      }),
      201
    );
  } catch (error) {
    return errorResponse(error);
  }
}
