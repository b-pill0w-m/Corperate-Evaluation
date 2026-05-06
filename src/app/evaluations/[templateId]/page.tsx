import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import { SubmissionForm } from "@/modules/evaluation/presentation/components/submission-form";

interface EvaluationPageProps {
  params: Promise<{ templateId: string }>;
}

export default async function EvaluationPage({ params }: EvaluationPageProps) {
  try {
    await getCurrentUser({ requireAuth: true });
  } catch {
    redirect("/login");
  }

  const { templateId } = await params;

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Evaluation Submission</h1>
      <p>
        <Link className="font-medium text-blue-600 hover:underline" href="/templates">
          View templates
        </Link>
      </p>
      <SubmissionForm templateId={templateId} />
    </main>
  );
}
