import { NextRequest } from "next/server";
import { recallTemplateUseCase } from "@/modules/evaluation/application/use-cases/recall-template.use-case";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const templateRepository = new MongooseTemplateRepository();

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params;
    const data = await recallTemplateUseCase(templateId, templateRepository);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}
