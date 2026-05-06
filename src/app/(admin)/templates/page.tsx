import Link from "next/link";
import { TemplateList } from "@/modules/evaluation/presentation/components/template-list";

export default function TemplatesPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Evaluation Templates</h1>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link className="font-medium text-blue-600 hover:underline" href="/templates/new">
          Create new template
        </Link>
        <Link className="font-medium text-blue-600 hover:underline" href="/users">
          Manage users
        </Link>
      </p>
      <TemplateList />
    </main>
  );
}
