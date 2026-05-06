import { NextRequest } from "next/server";
import { listSubmissionsUseCase } from "@/modules/evaluation/application/use-cases/list-submissions.use-case";
import { submitEvaluationUseCase } from "@/modules/evaluation/application/use-cases/submit-evaluation.use-case";
import { MongooseSubmissionRepository } from "@/modules/evaluation/infrastructure/repositories/submission.repository";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { MongooseAudienceChecker } from "@/modules/evaluation/infrastructure/adapters/MongooseAudienceChecker";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const templateRepository = new MongooseTemplateRepository();
const submissionRepository = new MongooseSubmissionRepository();
const audienceChecker = new MongooseAudienceChecker();

export async function GET(request: NextRequest) {
  try {
    const templateId = request.nextUrl.searchParams.get("templateId") ?? undefined;
    const data = await listSubmissionsUseCase(templateId, submissionRepository);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = await submitEvaluationUseCase(
      body,
      templateRepository,
      submissionRepository,
      audienceChecker
    );
    return ok(data, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
