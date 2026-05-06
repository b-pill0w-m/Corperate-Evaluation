import { NextRequest } from "next/server";
import { createTemplateUseCase } from "@/modules/evaluation/application/use-cases/create-template.use-case";
import { listTemplatesUseCase } from "@/modules/evaluation/application/use-cases/list-templates.use-case";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const templateRepository = new MongooseTemplateRepository();

export async function GET() {
  try {
    const data = await listTemplatesUseCase(templateRepository);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // #region agent log
    fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
      body: JSON.stringify({
        sessionId: "b8981e",
        runId: "pre-fix",
        hypothesisId: "H1-H4",
        location: "src/app/api/templates/route.ts:20",
        message: "POST /api/templates entered",
        data: { method: request.method, path: request.nextUrl.pathname },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    const body = await request.json();
    // #region agent log
    fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
      body: JSON.stringify({
        sessionId: "b8981e",
        runId: "pre-fix",
        hypothesisId: "H1",
        location: "src/app/api/templates/route.ts:35",
        message: "Request body parsed",
        data: {
          status: body?.status,
          mainTopicsCount: Array.isArray(body?.mainTopics) ? body.mainTopics.length : -1,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    const data = await createTemplateUseCase(body, templateRepository);
    return ok(data, 201);
  } catch (error) {
    const errorAsRecord = error as Record<string, unknown> | null;
    const errorAsAny = error as {
      name?: string;
      message?: string;
      code?: number;
      errors?: unknown;
      issues?: unknown;
    } | null;
    // #region agent log
    fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
      body: JSON.stringify({
        sessionId: "b8981e",
        runId: "pre-fix",
        hypothesisId: "H1-H4",
        location: "src/app/api/templates/route.ts:61",
        message: "POST /api/templates failed",
        data: {
          name: errorAsAny?.name ?? "UnknownError",
          message: errorAsAny?.message ?? "No message",
          code: errorAsAny?.code ?? null,
          hasValidationIssues: Array.isArray(errorAsAny?.issues),
          hasMongooseErrors:
            !!errorAsRecord &&
            typeof errorAsRecord === "object" &&
            "errors" in errorAsRecord &&
            !!errorAsAny?.errors,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    return errorResponse(error);
  }
}
