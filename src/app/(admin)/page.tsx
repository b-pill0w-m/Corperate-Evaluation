import Link from "next/link";
import { listSubmissionsUseCase } from "@/modules/evaluation/application/use-cases/list-submissions.use-case";
import { MongooseSubmissionRepository } from "@/modules/evaluation/infrastructure/repositories/submission.repository";

export default async function InboxPage() {
  const submissionRepository = new MongooseSubmissionRepository();
  const submissions = await listSubmissionsUseCase(undefined, submissionRepository);

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Inbox</h1>
        <p className="mt-1 text-sm text-slate-600">
          Recent evaluation submissions across all templates.
        </p>
      </div>

      {submissions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600 shadow-sm">
          <p>No submissions yet.</p>
          <p className="mt-2 text-sm">
            <Link href="/templates" className="font-medium text-blue-600 hover:underline">
              Manage templates
            </Link>{" "}
            to activate a template, then share the evaluation link.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-lg text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                  <th className="px-4 py-3 font-medium">Template</th>
                  <th className="px-4 py-3 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((row) => (
                  <tr key={row.id ?? `${row.templateId}-${row.submittedAt?.toString()}`}>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-800">
                      {row.submittedAt
                        ? new Date(row.submittedAt).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-900">
                        {row.templateId}
                      </code>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-800">
                      {row.calculated.totalWeightedScore.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
