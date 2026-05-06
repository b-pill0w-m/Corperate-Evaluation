"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface TemplateItem {
  id: string;
  name: string;
  status: "draft" | "active" | "inactive";
  totalScore: number;
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

export function TemplateList() {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loadError, setLoadError] = useState<string>("");

  const loadTemplates = useCallback(() => {
    setLoadError("");
    void fetch("/api/templates")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await parseApiError(response));
        }
        return response.json() as Promise<{ data?: TemplateItem[] }>;
      })
      .then((data) => setTemplates(data.data ?? []))
      .catch((fetchError: unknown) => {
        setLoadError(fetchError instanceof Error ? fetchError.message : "Failed to load");
      });
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadTemplates();
    });
  }, [loadTemplates]);

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Templates</h2>
      {loadError ? <p className="text-sm text-red-600">{loadError}</p> : null}
      <ul className="space-y-2">
        {templates.map((template) => (
          <li
            key={template.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
          >
            <div>
              <p className="font-medium text-slate-900">{template.name}</p>
              <p className="text-xs text-slate-500">
                Template ID: <code>{template.id}</code>
              </p>
              {template.status !== "active" ? (
                <p className="mt-1 text-xs text-amber-700">
                  Set business units and org scope on the publish page before evaluators can submit.
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                Total: {template.totalScore}
              </span>
              <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
                {template.status}
              </span>
              {template.status !== "active" ? (
                <Link
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-800"
                  href={`/templates/${template.id}/publish`}
                >
                  Publish setup
                </Link>
              ) : (
                <Link
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
                  href={`/templates/${template.id}/publish`}
                >
                  Publish scope
                </Link>
              )}
              <Link
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
                href={`/templates/${template.id}/edit`}
              >
                Details
              </Link>
              <Link
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
                href={`/evaluations/${template.id}`}
              >
                Evaluate
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
