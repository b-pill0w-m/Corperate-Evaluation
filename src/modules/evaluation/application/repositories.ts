import type {
  EvaluationCycle,
  EvaluationSubmission,
  EvaluationTemplate,
} from "../domain/types";

export interface TemplateRepository {
  create(input: Partial<EvaluationTemplate>): Promise<EvaluationTemplate>;
  list(): Promise<EvaluationTemplate[]>;
  findById(id: string): Promise<EvaluationTemplate | null>;
  updateById(
    id: string,
    patch: Partial<EvaluationTemplate>
  ): Promise<EvaluationTemplate | null>;
}

export interface SubmissionRepository {
  create(input: Partial<EvaluationSubmission>): Promise<EvaluationSubmission>;
  listByTemplateId(templateId?: string): Promise<EvaluationSubmission[]>;
}

export interface EvaluationCycleRepository {
  create(input: Partial<EvaluationCycle>): Promise<EvaluationCycle>;
  list(): Promise<EvaluationCycle[]>;
  findById(id: string): Promise<EvaluationCycle | null>;
}
