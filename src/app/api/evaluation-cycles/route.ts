import { NextRequest } from "next/server";
import { createEvaluationCycleUseCase } from "@/modules/evaluation/application/use-cases/create-evaluation-cycle.use-case";
import { listEvaluationCyclesUseCase } from "@/modules/evaluation/application/use-cases/list-evaluation-cycles.use-case";
import { MongooseEvaluationCycleRepository } from "@/modules/evaluation/infrastructure/repositories/cycle.repository";
import { MongooseTemplateRepository } from "@/modules/evaluation/infrastructure/repositories/template.repository";
import { errorResponse, ok } from "@/modules/evaluation/presentation/http";

const cycleRepository = new MongooseEvaluationCycleRepository();
const templateRepository = new MongooseTemplateRepository();

export async function GET() {
  try {
    const data = await listEvaluationCyclesUseCase(cycleRepository);
    return ok(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = await createEvaluationCycleUseCase(body, cycleRepository, templateRepository);
    return ok(data, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
