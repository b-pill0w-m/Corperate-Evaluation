import type { EvaluationTemplate } from "../../domain/types";

export type ScoreOptionInput = {
  key: string;
  label: string;
  value: number;
  order: number;
};

export type SubTopicInput = {
  key: string;
  title: string;
  description: string;
  weight: number;
  order: number;
};

export type MainTopicInput = {
  key: string;
  title: string;
  description: string;
  weight: number;
  order: number;
  subTopics: SubTopicInput[];
};

export type TemplateInput = {
  name: string;
  description: string;
  status: "draft" | "active" | "inactive";
  totalScore: number;
  /** One shared score scale for all sub-topics */
  scoreOptions: ScoreOptionInput[];
  mainTopics: MainTopicInput[];
};

export const defaultCreateTemplate: TemplateInput = {
  name: "Employee Performance Evaluation 2026",
  description: "Annual employee assessment",
  status: "draft",
  totalScore: 100,
  scoreOptions: [
    { key: "poor", label: "Poor", value: 1, order: 0 },
    { key: "fair", label: "Fair", value: 2, order: 1 },
    { key: "good", label: "Good", value: 3, order: 2 },
    { key: "very-good", label: "Very Good", value: 4, order: 3 },
    { key: "excellent", label: "Excellent", value: 5, order: 4 },
  ],
  mainTopics: [
    {
      key: "work-quality",
      title: "Work Quality",
      description: "",
      weight: 100,
      order: 0,
      subTopics: [
        {
          key: "accuracy",
          title: "Accuracy",
          description: "",
          weight: 100,
          order: 0,
        },
      ],
    },
  ],
};

export function templateFromApi(template: EvaluationTemplate): TemplateInput {
  return {
    name: template.name,
    description: template.description ?? "",
    status: template.status,
    totalScore: template.totalScore,
    scoreOptions: template.scoreOptions.map((o) => ({
      key: o.key,
      label: o.label,
      value: o.value,
      order: o.order,
    })),
    mainTopics: template.mainTopics.map((m) => ({
      key: m.key,
      title: m.title,
      description: m.description ?? "",
      weight: m.weight,
      order: m.order,
      subTopics: m.subTopics.map((s) => ({
        key: s.key,
        title: s.title,
        description: s.description ?? "",
        weight: s.weight,
        order: s.order,
      })),
    })),
  };
}

/** Body for PATCH / POST — topic descriptions omitted when empty to satisfy optional schema cleanly */
export function templateToPayload(form: TemplateInput): Record<string, unknown> {
  const mainTopics = form.mainTopics.map((m) => ({
    key: m.key,
    title: m.title,
    ...(m.description.trim() ? { description: m.description.trim() } : {}),
    weight: m.weight,
    order: m.order,
    subTopics: m.subTopics.map((s) => ({
      key: s.key,
      title: s.title,
      ...(s.description.trim() ? { description: s.description.trim() } : {}),
      weight: s.weight,
      order: s.order,
    })),
  }));

  return {
    name: form.name,
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    status: form.status,
    totalScore: form.totalScore,
    scoreOptions: form.scoreOptions.map((o) => ({
      key: o.key,
      label: o.label,
      value: o.value,
      order: o.order,
    })),
    mainTopics,
  };
}
