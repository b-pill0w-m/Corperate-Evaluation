import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createUser,
  listUsers,
} from "@/modules/access/application/use-cases/manage-users.use-case";
import {
  MongooseDepartmentRepository,
  MongooseJobLevelRepository,
  MongoosePositionRepository,
  MongooseUserRepository,
} from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

export async function GET() {
  try {
    const currentUser = await getCurrentUser({ requireAuth: true });
    if (!currentUser.roleIds.includes("role-admin")) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return ok(await listUsers(new MongooseUserRepository()));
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
    return ok(
      await createUser(
        payload,
        new MongooseUserRepository(),
        new MongooseDepartmentRepository(),
        new MongoosePositionRepository(),
        new MongooseJobLevelRepository()
      ),
      201
    );
  } catch (error) {
    return errorResponse(error);
  }
}
