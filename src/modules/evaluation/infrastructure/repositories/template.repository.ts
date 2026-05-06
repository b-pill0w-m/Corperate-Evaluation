import { connectToDatabase } from "@/lib/db/mongoose";
import type { TemplateRepository } from "../../application/repositories";
import type { EvaluationTemplate } from "../../domain/types";
import { EvaluationTemplateModel } from "../mongoose/schemas/evaluation-template.schema";
import { mapTemplateDoc } from "./mappers";

export class MongooseTemplateRepository implements TemplateRepository {
  async create(input: Partial<EvaluationTemplate>): Promise<EvaluationTemplate> {
    await connectToDatabase();
    const created = await EvaluationTemplateModel.create(input);
    return mapTemplateDoc(created.toObject());
  }

  async list(): Promise<EvaluationTemplate[]> {
    await connectToDatabase();
    const docs = await EvaluationTemplateModel.find().sort({ updatedAt: -1 }).lean();
    return docs.map(mapTemplateDoc);
  }

  async findById(id: string): Promise<EvaluationTemplate | null> {
    await connectToDatabase();
    const doc = await EvaluationTemplateModel.findById(id).lean();
    return doc ? mapTemplateDoc(doc) : null;
  }

  async updateById(
    id: string,
    patch: Partial<EvaluationTemplate>
  ): Promise<EvaluationTemplate | null> {
    await connectToDatabase();
    const doc = await EvaluationTemplateModel.findByIdAndUpdate(id, patch, {
      new: true,
      runValidators: true,
    }).lean();
    return doc ? mapTemplateDoc(doc) : null;
  }
}
