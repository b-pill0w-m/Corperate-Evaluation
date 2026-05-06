import { connectToDatabase } from "@/lib/db/mongoose";
import type { SubmissionRepository } from "../../application/repositories";
import type { EvaluationSubmission } from "../../domain/types";
import { EvaluationSubmissionModel } from "../mongoose/schemas/evaluation-submission.schema";
import { mapSubmissionDoc } from "./mappers";

export class MongooseSubmissionRepository implements SubmissionRepository {
  async create(input: Partial<EvaluationSubmission>): Promise<EvaluationSubmission> {
    await connectToDatabase();
    const created = await EvaluationSubmissionModel.create(input);
    return mapSubmissionDoc(created.toObject());
  }

  async listByTemplateId(templateId?: string): Promise<EvaluationSubmission[]> {
    await connectToDatabase();
    const query = templateId ? { templateId } : {};
    const docs = await EvaluationSubmissionModel.find(query)
      .sort({ submittedAt: -1 })
      .lean();
    return docs.map(mapSubmissionDoc);
  }
}
