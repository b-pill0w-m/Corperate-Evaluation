import { NextRequest } from "next/server";
import { getTemplateUseCase } from "@/modules/evaluation/application/use-cases/get-template.use-case";
import { updateTemplateUseCase } from "@/modules/evaluation/application/use-cases/update-template.use-case";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const templateRepository = new MongooseTemplateRepository();

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params;
    const data = await getTemplateUseCase(templateId, templateRepository);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params;
    const body = await request.json();
    const data = await updateTemplateUseCase(templateId, body, templateRepository);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}
