import { connectToDatabase } from "../src/lib/db/mongoose";
import { EvaluationTemplateModel } from "../src/modules/evaluation/infrastructure/mongoose/schemas/evaluation-template.schema";
import {
  AccessUserModel,
  BusinessUnitModel,
  DepartmentModel,
  DivisionModel,
  JobLevelModel,
  PositionModel,
  RoleModel,
} from "../src/modules/evaluation/infrastructure/mongoose/schemas/access-control.schema";

const seedRoles = [
  { _id: "role-admin", name: "Admin" },
  { _id: "role-manager", name: "Manager" },
  { _id: "role-employee", name: "Employee" },
];

const seedBusinessUnits = [
  { _id: "bu-hq", name: "Headquarters" },
  { _id: "bu-sales", name: "Sales" },
  { _id: "bu-product", name: "Product" },
];

const seedDivisions = [
  { _id: "div-hq-core", name: "HQ Core", buId: "bu-hq" },
  { _id: "div-sales-go-to-market", name: "Go-To-Market", buId: "bu-sales" },
  { _id: "div-product-engineering", name: "Engineering", buId: "bu-product" },
];

const seedDepartments = [
  { _id: "dept-hq-ops", name: "HQ Operations", divisionId: "div-hq-core", buId: "bu-hq" },
  { _id: "dept-sales-field", name: "Field Sales", divisionId: "div-sales-go-to-market", buId: "bu-sales" },
  { _id: "dept-product-eng", name: "Engineering", divisionId: "div-product-engineering", buId: "bu-product" },
];

const seedPositions = [
  { _id: "pos-director", name: "Director" },
  { _id: "pos-manager", name: "Manager" },
  { _id: "pos-staff", name: "Staff" },
];

const seedJobLevels = [
  { _id: "jl-l1", name: "L1 — Associate", rank: 1 },
  { _id: "jl-l2", name: "L2 — Professional", rank: 2 },
  { _id: "jl-l3", name: "L3 — Senior", rank: 3 },
  { _id: "jl-m1", name: "M1 — Manager", rank: 10 },
];

const seedUsers = [
  {
    _id: "user-admin",
    name: "System Admin",
    email: "admin@example.com",
    roleIds: ["role-admin"],
    positionId: "pos-director",
    departmentId: "dept-hq-ops",
    jobLevelId: "jl-m1",
  },
  {
    _id: "user-manager-1",
    name: "Manager One",
    email: "manager1@example.com",
    roleIds: ["role-manager"],
    positionId: "pos-manager",
    departmentId: "dept-sales-field",
    jobLevelId: "jl-m1",
  },
  {
    _id: "user-employee-1",
    name: "Employee One",
    email: "employee1@example.com",
    roleIds: ["role-employee"],
    positionId: "pos-staff",
    departmentId: "dept-product-eng",
    jobLevelId: "jl-l2",
  },
];

async function seedAccessData() {
  if ((await RoleModel.countDocuments()) === 0) await RoleModel.insertMany(seedRoles);
  if ((await BusinessUnitModel.countDocuments()) === 0) await BusinessUnitModel.insertMany(seedBusinessUnits);
  if ((await DivisionModel.countDocuments()) === 0) await DivisionModel.insertMany(seedDivisions);
  if ((await DepartmentModel.countDocuments()) === 0) await DepartmentModel.insertMany(seedDepartments);
  if ((await PositionModel.countDocuments()) === 0) await PositionModel.insertMany(seedPositions);
  if ((await JobLevelModel.countDocuments()) === 0) await JobLevelModel.insertMany(seedJobLevels);
  if ((await AccessUserModel.countDocuments()) === 0) await AccessUserModel.insertMany(seedUsers);
  console.log("Access data seeded");
}

const sharedScoreOptions = [
  { key: "poor", label: "Poor", value: 1, order: 0 },
  { key: "fair", label: "Fair", value: 2, order: 1 },
  { key: "good", label: "Good", value: 3, order: 2 },
  { key: "very-good", label: "Very Good", value: 4, order: 3 },
  { key: "excellent", label: "Excellent", value: 5, order: 4 },
];

async function seed() {
  await connectToDatabase();
  await seedAccessData();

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
