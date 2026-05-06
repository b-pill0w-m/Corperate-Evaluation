# Configurable Evaluation System

Next.js (App Router) + TypeScript + MongoDB + Mongoose implementation for configurable evaluation templates, weighted scoring, and evaluation submissions.

## Tech Stack

- Next.js App Router
- TypeScript
- MongoDB
- Mongoose
- Tailwind CSS
- Zod for server-side validation
- REST API using Next.js Route Handlers

## Project Structure

- `src/modules/evaluation/domain`: domain types and domain errors
- `src/modules/evaluation/application`: use cases and domain services
- `src/modules/evaluation/infrastructure`: Mongoose schemas and repository implementations
- `src/modules/evaluation/presentation`: shared HTTP response helpers and client components
- `src/app/api`: REST endpoints
- `src/app/(admin)` and `src/app/evaluations`: UI pages

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure MongoDB URI:

```bash
export MONGODB_URI="mongodb://127.0.0.1:27017/evaluation_system"
```

3. Run development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Seed Data

Run the seed script:

```bash
npm run seed
```

This inserts an active template called `Employee Performance Evaluation 2026`.

## Stable Key Interface

The system uses custom stable keys in addition to Mongo `_id`:

- `EvaluationTemplate.key`
- `MainTopic.key`
- `SubTopic.key`
- `ScoreOption.key`

Evaluation submission payloads should use key references:

```json
{
  "templateId": "680....",
  "evaluateeId": "employee-001",
  "responses": [
    {
      "mainTopicKey": "work-quality",
      "subTopicKey": "accuracy",
      "selectedScore": 4
    }
  ]
}
```

`mainTopicId` and `subTopicId` are still accepted as fallback for compatibility.

## REST API

- `POST /api/templates` create template
- `GET /api/templates` list templates
- `GET /api/templates/:templateId` get template detail
- `PATCH /api/templates/:templateId` update template (non-active only)
- `POST /api/templates/:templateId/activate` validate and activate template
- `POST /api/evaluations` submit evaluation and calculate score
- `GET /api/evaluations?templateId=<id>` list submissions

## Score Formula

For each sub topic:

```text
subTopicFinalScore =
  (selectedScore / maxScoreOfSubTopic)
  * subTopicWeight
  * mainTopicWeight
  / 100
```

Final score:

```text
totalScore = sum(all subTopicFinalScore)
```

The API returns final score rounded to 2 decimals and per-subtopic breakdown.

## Tailwind UI

Tailwind CSS is configured through:

- `postcss.config.mjs`
- `src/app/globals.css` (`@import "tailwindcss"`)

Main UI pages and form components now use Tailwind utility classes.
