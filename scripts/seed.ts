import { connectToDatabase } from "../src/lib/db/mongoose";
import { EvaluationTemplateModel } from "../src/modules/evaluation/infrastructure/mongoose/schemas/evaluation-template.schema";

const sharedScoreOptions = [
  { key: "poor", label: "Poor", value: 1, order: 0 },
  { key: "fair", label: "Fair", value: 2, order: 1 },
  { key: "good", label: "Good", value: 3, order: 2 },
  { key: "very-good", label: "Very Good", value: 4, order: 3 },
  { key: "excellent", label: "Excellent", value: 5, order: 4 },
];

async function seed() {
  await connectToDatabase();

  await EvaluationTemplateModel.deleteMany({});

  await EvaluationTemplateModel.create({
    key: "employee-performance-2026",
    name: "Employee Performance Evaluation 2026",
    description: "Annual employee assessment",
    status: "active",
    totalScore: 100,
    version: 1,
    scoreOptions: sharedScoreOptions,
    createdBy: "seed-admin",
    updatedBy: "seed-admin",
    mainTopics: [
      {
        key: "work-quality",
        title: "Work Quality",
        weight: 40,
        order: 0,
        subTopics: [
          {
            key: "accuracy",
            title: "Accuracy",
            weight: 50,
            order: 0,
          },
          {
            key: "speed",
            title: "Speed",
            weight: 30,
            order: 1,
          },
          {
            key: "problem-solving",
            title: "Problem Solving",
            weight: 20,
            order: 2,
          },
        ],
      },
      {
        key: "teamwork",
        title: "Teamwork",
        weight: 25,
        order: 1,
        subTopics: [
          {
            key: "collaboration",
            title: "Collaboration",
            weight: 100,
            order: 0,
          },
        ],
      },
      {
        key: "responsibility",
        title: "Responsibility",
        weight: 20,
        order: 2,
        subTopics: [
          {
            key: "ownership",
            title: "Ownership",
            weight: 100,
            order: 0,
          },
        ],
      },
      {
        key: "communication",
        title: "Communication",
        weight: 15,
        order: 3,
        subTopics: [
          {
            key: "clarity",
            title: "Clarity",
            weight: 100,
            order: 0,
          },
        ],
      },
    ],
  });

  console.log("Seed complete");
  process.exit(0);
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
