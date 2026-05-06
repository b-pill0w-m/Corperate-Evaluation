import { connectToDatabase } from "@/lib/db/mongoose";
import type { EvaluationCycleRepository } from "../../application/repositories";
import type { EvaluationCycle } from "../../domain/types";
import { EvaluationCycleModel } from "../mongoose/schemas/evaluation-cycle.schema";
import { mapEvaluationCycleDoc } from "./mappers";

export class MongooseEvaluationCycleRepository implements EvaluationCycleRepository {
  async create(input: Partial<EvaluationCycle>): Promise<EvaluationCycle> {
    await connectToDatabase();
    const created = await EvaluationCycleModel.create(input);
    return mapEvaluationCycleDoc(created.toObject());
  }

  async list(): Promise<EvaluationCycle[]> {
    await connectToDatabase();
    const docs = await EvaluationCycleModel.find().sort({ updatedAt: -1 }).lean();
    return docs.map(mapEvaluationCycleDoc);
  }

  async findById(id: string): Promise<EvaluationCycle | null> {
    await connectToDatabase();
    const doc = await EvaluationCycleModel.findById(id).lean();
    return doc ? mapEvaluationCycleDoc(doc) : null;
  }
}
