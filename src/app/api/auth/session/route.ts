import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

export async function GET() {
  try {
    const user = await getCurrentUser({ requireAuth: true });
    return ok(user);
  } catch (error) {
    return errorResponse(error);
  }
}
