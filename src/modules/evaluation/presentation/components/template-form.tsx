"use client";

import Link from "next/link";
import { useState } from "react";
import { TemplateFields } from "./template-fields";
import { defaultCreateTemplate, templateToPayload } from "./template-input.types";
import { useTemplateFormState } from "./use-template-form-state";

export function TemplateForm() {
  const { form, setForm: _syncForm, ...actions } = useTemplateFormState(defaultCreateTemplate);
  void _syncForm;
  const [result, setResult] = useState<string>("");
  const [createdTemplateId, setCreatedTemplateId] = useState<string | null>(null);

  async function onSubmit() {
    setResult("Submitting...");
    setCreatedTemplateId(null);
    const response = await fetch("/api/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(templateToPayload(form)),
    });
    const data = (await response.json()) as { data?: { id?: string } };
    if (response.ok && data.data?.id) {
      setCreatedTemplateId(data.data.id);
    }
    setResult(JSON.stringify(data, null, 2));
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Create Template</h2>

      <TemplateFields form={form} readOnly={false} showStatusField actions={actions} />

      <div className="flex items-center gap-3">
        <button
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          type="button"
          onClick={onSubmit}
        >
          Save template
        </button>
        <span className="text-xs text-slate-500">
          ระบบจะส่งข้อมูลจากฟอร์มนี้เข้า `/api/templates`
        </span>
      </div>
      {createdTemplateId ? (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <p className="font-medium">Template saved</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <Link
                className="font-medium text-blue-700 underline hover:text-blue-800"
                href="/templates"
              >
                Manage templates
              </Link>{" "}
              — use Publish there before evaluators can submit scores.
            </li>
            <li>
              <Link
                className="font-medium text-blue-700 underline hover:text-blue-800"
                href={`/evaluations/${createdTemplateId}`}
              >
                Open evaluation form
              </Link>{" "}
              (requires an active template)
            </li>
          </ul>
        </div>
      ) : null}
      <pre className="overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
        {result}
      </pre>
    </section>
  );
}
