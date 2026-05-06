import { TemplatePublishPanel } from "@/modules/evaluation/presentation/components/template-publish-panel";

interface TemplatePublishPageProps {
  params: Promise<{ templateId: string }>;
}

export default async function TemplatePublishPage({ params }: TemplatePublishPageProps) {
  const { templateId } = await params;

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6 md:p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Publish evaluation</h1>
      <TemplatePublishPanel templateId={templateId} />
    </main>
  );
}
