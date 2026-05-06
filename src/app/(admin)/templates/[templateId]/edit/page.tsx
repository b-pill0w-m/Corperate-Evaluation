import { TemplateDetailEditor } from "@/modules/evaluation/presentation/components/template-detail-editor";

interface TemplateEditPageProps {
  params: Promise<{ templateId: string }>;
}

export default async function TemplateEditPage({ params }: TemplateEditPageProps) {
  const { templateId } = await params;

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6 md:p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Template detail</h1>
      <TemplateDetailEditor templateId={templateId} />
    </main>
  );
}
