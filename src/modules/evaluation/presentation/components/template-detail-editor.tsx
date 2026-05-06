"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { EvaluationTemplate } from "../../domain/types";
import { ConfirmModal } from "./confirm-modal";
import { TemplateFields } from "./template-fields";
import { templateFromApi, templateToPayload } from "./template-input.types";
import { useTemplateFormState } from "./use-template-form-state";

async function parseApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

interface TemplateDetailEditorProps {
  templateId: string;
}

const emptyTemplateForHook: EvaluationTemplate = {
  name: "",
  description: "",
  status: "draft",
  totalScore: 100,
  version: 1,
  scoreOptions: [],
  mainTopics: [],
};

export function TemplateDetailEditor({ templateId }: TemplateDetailEditorProps) {
  const { form, setForm, ...fieldActions } = useTemplateFormState(
    templateFromApi(emptyTemplateForHook)
  );

  const [serverStatus, setServerStatus] = useState<EvaluationTemplate["status"] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recalling, setRecalling] = useState(false);
  const [recallConfirmOpen, setRecallConfirmOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch(`/api/templates/${templateId}`);
      if (!response.ok) {
        setLoadError(await parseApiError(response));
        return;
      }
      const body = (await response.json()) as { data: EvaluationTemplate };
      const t = body.data;
      setServerStatus(t.status);
      setForm(templateFromApi(t));
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [templateId, setForm]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const readOnly = serverStatus === "active";

  async function save() {
    if (readOnly) {
      return;
    }
    setActionError("");
    setSaving(true);
    try {
      const response = await fetch(`/api/templates/${templateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(templateToPayload(form)),
      });
      const raw = await response.json();
      if (!response.ok) {
        setActionError((raw as { error?: string }).error ?? "Save failed");
        return;
      }
      const data = raw as { data: EvaluationTemplate };
      setServerStatus(data.data.status);
      setForm(templateFromApi(data.data));
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function executeRecall() {
    setRecallConfirmOpen(false);
    setActionError("");
    setRecalling(true);
    try {
      const response = await fetch(`/api/templates/${templateId}/recall`, {
        method: "POST",
      });
      if (!response.ok) {
        setActionError(await parseApiError(response));
        return;
      }
      const body = (await response.json()) as { data: EvaluationTemplate };
      setServerStatus(body.data.status);
      setForm(templateFromApi(body.data));
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Recall failed");
    } finally {
      setRecalling(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-slate-600">Loading template…</p>
    );
  }

  if (loadError) {
    return <p className="text-sm text-red-600">{loadError}</p>;
  }

  return (
    <div className="space-y-4">
      <ConfirmModal
        open={recallConfirmOpen}
        title="Recall this template?"
        message="Evaluators will not be able to submit new evaluations until you publish again."
        confirmLabel="Recall"
        cancelLabel="Cancel"
        confirmVariant="danger"
        onCancel={() => setRecallConfirmOpen(false)}
        onConfirm={() => void executeRecall()}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Template ID: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-900">{templateId}</code>
        </p>
        <Link
          className="text-sm font-medium text-blue-600 hover:underline"
          href="/templates"
        >
          Back to list
        </Link>
      </div>

      {readOnly ? (
        <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <p className="flex flex-wrap items-center gap-2">
            <span>Status:</span>
            <span className="rounded bg-amber-200/80 px-2 py-0.5 text-xs font-semibold uppercase text-amber-950">
              {serverStatus}
            </span>
          </p>
          <p>
            This template is published (active). Recall it to edit structure and settings, or open
            the evaluation link below for submissions. To view or change who can access this
            evaluation, use{" "}
            <Link className="font-medium text-amber-900 underline" href={`/templates/${templateId}/publish`}>
              Publish evaluation
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
          Save changes with Save. When the form is ready, open{" "}
          <Link className="font-medium text-blue-700 underline" href={`/templates/${templateId}/publish`}>
            Publish evaluation
          </Link>{" "}
          to choose business units and org units, then activate.
        </div>
      )}

      {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}

      <TemplateFields
        form={form}
        readOnly={readOnly}
        showStatusField={!readOnly}
        actions={fieldActions}
      />

      {readOnly ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={recalling}
            className="rounded-lg border border-amber-700 bg-white px-4 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-50 disabled:opacity-50"
            onClick={() => setRecallConfirmOpen(true)}
          >
            {recalling ? "Recalling…" : "Recall (unpublish)"}
          </button>
          <Link
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            href={`/evaluations/${templateId}`}
          >
            Open evaluation form
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
          <Link
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
            href={`/templates/${templateId}/publish`}
          >
            Publish evaluation…
          </Link>
          <Link
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
            href={`/evaluations/${templateId}`}
          >
            Preview evaluation form
          </Link>
        </div>
      )}
    </div>
  );
}
