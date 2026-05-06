import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createDivision,
  listDivisions,
} from "@/modules/evaluation/infrastructure/repositories/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";
import { isAdminError, requireAdmin } from "@/lib/access/require-admin";

export async function GET() {
  try {
    await requireAdmin();
    return ok(await listDivisions());
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}

const createSchema = z.object({
  name: z.string().min(1).max(200),
  buId: z.string().min(1).max(64),
  id: z.string().min(1).max(64).optional(),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const payload = createSchema.parse(await request.json());
    return ok(await createDivision(payload), 201);
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}
