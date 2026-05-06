"use client";

import { useEffect, useMemo, useState } from "react";
import type { EvaluationTemplate, MainTopic, SubTopic } from "../../domain/types";

interface SubmissionFormProps {
  templateId: string;
}

function topicResponseKey(mainKey: string, subKey: string) {
  return `${mainKey}:${subKey}`;
}

function sortedMainTopics(template: EvaluationTemplate): MainTopic[] {
  return [...template.mainTopics].sort((a, b) => a.order - b.order);
}

function sortedSubTopics(main: MainTopic): SubTopic[] {
  return [...main.subTopics].sort((a, b) => a.order - b.order);
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

export function SubmissionForm({ templateId }: SubmissionFormProps) {
  const [template, setTemplate] = useState<EvaluationTemplate | null>(null);
  const [loadError, setLoadError] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [evaluateeId, setEvaluateeId] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setLoading(true);
      setLoadError("");
      setTemplate(null);
      setScores({});
    });

    void fetch(`/api/templates/${templateId}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await parseApiError(response));
        }
        return response.json() as Promise<{ data: EvaluationTemplate }>;
      })
      .then((body) => {
        setTemplate(body.data);
      })
      .catch((e: unknown) => {
        setLoadError(e instanceof Error ? e.message : "Failed to load template");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [templateId]);

  const allSubTopicKeys = useMemo(() => {
    if (!template) {
      return [] as string[];
    }
    const keys: string[] = [];
    for (const main of sortedMainTopics(template)) {
      for (const sub of sortedSubTopics(main)) {
        keys.push(topicResponseKey(main.key, sub.key));
      }
    }
    return keys;
  }, [template]);

  const allScoresSelected =
    allSubTopicKeys.length > 0 && allSubTopicKeys.every((k) => scores[k] !== undefined);

  const hasScoreScale = (template?.scoreOptions.length ?? 0) > 0;
  const canSubmit =
    template?.status === "active" &&
    hasScoreScale &&
    allScoresSelected &&
    !submitting &&
    !loading;

  function setScore(mainKey: string, subKey: string, value: number) {
    const key = topicResponseKey(mainKey, subKey);
    setScores((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit() {
    if (!template || !canSubmit) {
      return;
    }
    setSubmitting(true);
    setResult("Submitting...");
    const responses = sortedMainTopics(template).flatMap((main) =>
      sortedSubTopics(main).map((sub) => ({
        mainTopicKey: main.key,
        subTopicKey: sub.key,
        selectedScore: scores[topicResponseKey(main.key, sub.key)]!,
      }))
    );

    const payload = {
      templateId: template.id ?? templateId,
      ...(evaluateeId.trim() ? { evaluateeId: evaluateeId.trim() } : {}),
      responses,
    };

    try {
      const response = await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setResult(
          JSON.stringify({ error: data.error ?? "Submission failed" }, null, 2)
        );
        return;
      }
      const total = (data as { data?: { calculated?: { totalWeightedScore?: number } } })
        .data?.calculated?.totalWeightedScore;
      const summary =
        typeof total === "number"
          ? `Submitted. Total weighted score: ${total}\n\n`
          : "";
      setResult(`${summary}${JSON.stringify(data, null, 2)}`);
    } catch (e: unknown) {
      setResult(
        JSON.stringify(
          { error: e instanceof Error ? e.message : "Submission failed" },
          null,
          2
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-600">Loading template…</p>
      </section>
    );
  }

  if (loadError || !template) {
    return (
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-red-600">{loadError || "Template not found"}</p>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{template.name}</h2>
        {template.description ? (
          <p className="mt-1 text-sm text-slate-600">{template.description}</p>
        ) : null}
        <p className="mt-1 text-xs text-slate-500">
          Status: <span className="font-medium text-slate-700">{template.status}</span>
        </p>
      </div>

      {template.status !== "active" ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This template is not published yet. Publish it from the templates list before
          submitting an evaluation.
        </div>
      ) : null}
      {template.status === "active" && !hasScoreScale ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          This template has no score scale configured. Add score levels on the template detail
          page, then publish again.
        </div>
      ) : null}

      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Evaluatee ID (optional)</span>
        <input
          type="text"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          value={evaluateeId}
          onChange={(e) => setEvaluateeId(e.target.value)}
          placeholder="e.g. employee-001"
          disabled={template.status !== "active"}
        />
      </label>

      <div className="space-y-6">
        {sortedMainTopics(template).map((main) => (
          <div key={main.key} className="space-y-4 rounded-lg border border-slate-200 p-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">{main.title}</h3>
              {main.description ? (
                <p className="text-sm text-slate-600">{main.description}</p>
              ) : null}
            </div>
            {sortedSubTopics(main).map((sub) => {
              const options = [...template.scoreOptions].sort((a, b) => a.order - b.order);
              const groupName = topicResponseKey(main.key, sub.key);
              return (
                <fieldset
                  key={sub.key}
                  className="space-y-2 rounded-md bg-slate-50 p-3"
                  disabled={template.status !== "active"}
                >
                  <legend className="text-sm font-medium text-slate-800">{sub.title}</legend>
                  {sub.description ? (
                    <p className="text-xs text-slate-600">{sub.description}</p>
                  ) : null}
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {options.map((option) => (
                      <label
                        key={option.key}
                        className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 has-checked:border-blue-400 has-checked:ring-1 has-checked:ring-blue-200"
                      >
                        <input
                          type="radio"
                          className="text-blue-600 focus:ring-blue-500"
                          name={groupName}
                          value={option.value}
                          checked={scores[groupName] === option.value}
                          onChange={() => setScore(main.key, sub.key, option.value)}
                        />
                        <span>
                          {option.label}{" "}
                          <span className="text-slate-500">({option.value})</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={() => void onSubmit()}
          disabled={!canSubmit}
        >
          {submitting ? "Submitting…" : "Submit evaluation"}
        </button>
        {template.status === "active" && hasScoreScale && !allScoresSelected ? (
          <span className="text-xs text-slate-500">Select a score for every item.</span>
        ) : null}
      </div>

      {result ? (
        <pre className="max-h-96 overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100 whitespace-pre-wrap">
          {result}
        </pre>
      ) : null}
    </section>
  );
}
