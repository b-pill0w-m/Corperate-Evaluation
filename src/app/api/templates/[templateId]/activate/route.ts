import { NextRequest } from "next/server";
import { activateTemplateUseCase } from "@/modules/evaluation/application/use-cases/activate-template.use-case";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const templateRepository = new MongooseTemplateRepository();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params;
    let audience: unknown = undefined;
    try {
      const body = await request.json();
      audience = body?.audience;
    } catch {
      audience = undefined;
    }
    const data = await activateTemplateUseCase(templateId, templateRepository, audience);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}
