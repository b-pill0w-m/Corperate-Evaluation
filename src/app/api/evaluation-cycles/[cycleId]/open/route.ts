import { NextRequest } from "next/server";
import { openEvaluationCycleUseCase } from "@/modules/evaluation/application/use-cases/open-evaluation-cycle.use-case";
import { MongooseEvaluationCycleRepository } from "@/modules/evaluation/infrastructure/repositories/cycle.repository";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const cycleRepository = new MongooseEvaluationCycleRepository();
const templateRepository = new MongooseTemplateRepository();

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ cycleId: string }> }
) {
  try {
    const { cycleId } = await context.params;
    const data = await openEvaluationCycleUseCase(
      cycleId,
      cycleRepository,
      templateRepository
    );
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}
