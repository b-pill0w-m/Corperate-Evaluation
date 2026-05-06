import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createBusinessUnit,
  listBusinessUnits,
} from "@/modules/access/application/use-cases/manage-business-units.use-case";
import { MongooseBusinessUnitRepository } from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";
import { isAdminError, requireAdmin } from "@/lib/access/require-admin";

export async function GET() {
  try {
    await requireAdmin();
    return ok(await listBusinessUnits(new MongooseBusinessUnitRepository()));
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}

const createSchema = z.object({
  name: z.string().min(1).max(200),
  id: z.string().min(1).max(64).optional(),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const payload = createSchema.parse(await request.json());
    return ok(
      await createBusinessUnit(payload, new MongooseBusinessUnitRepository()),
      201
    );
  } catch (error) {
    if (isAdminError(error)) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    return errorResponse(error);
  }
}
