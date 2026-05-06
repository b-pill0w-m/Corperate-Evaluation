import Link from "next/link";
import { TemplateForm } from "@/modules/evaluation/presentation/components/template-form";

export default function CreateTemplatePage() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Create Evaluation Template</h1>
      <p>
        <Link className="font-medium text-blue-600 hover:underline" href="/templates">
          Back to templates
        </Link>
      </p>
      <TemplateForm />
    </main>
  );
}
