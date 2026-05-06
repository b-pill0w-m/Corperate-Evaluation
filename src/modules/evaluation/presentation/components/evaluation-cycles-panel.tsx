"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EvaluationCycle, EvaluationCycleMode } from "../../domain/types";

interface TemplateItem {
  id: string;
  name: string;
  status: string;
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

const modeLabels: Record<EvaluationCycleMode, string> = {
  always_on: "Continuous (always open)",
  periodic: "Cycle-based (open/close per period)",
};

const modeHelp: Record<EvaluationCycleMode, string> = {
  always_on:
    "Keep the linked template open continuously. Use Close only when you need to pause submissions.",
  periodic:
    "Use a period label (e.g. January 2026 or Q1 2026). Open at the start of the period and Close when the period ends.",
};

export function EvaluationCyclesPanel() {
  const [cycles, setCycles] = useState<EvaluationCycle[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [filterMode, setFilterMode] = useState<EvaluationCycleMode | "all">("all");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [mode, setMode] = useState<EvaluationCycleMode>("periodic");
  const [templateId, setTemplateId] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [busyCycleId, setBusyCycleId] = useState<string | null>(null);

  const templateById = useMemo(() => {
    const m = new Map<string, TemplateItem>();
    for (const t of templates) {
      m.set(t.id, t);
    }
    return m;
  }, [templates]);

  const load = useCallback(async () => {
    setLoadError("");
    setLoading(true);
    try {
      const [cRes, tRes] = await Promise.all([
        fetch("/api/evaluation-cycles"),
        fetch("/api/templates"),
      ]);
      if (!cRes.ok) {
        setLoadError(await parseApiError(cRes));
        return;
      }
      if (!tRes.ok) {
        setLoadError(await parseApiError(tRes));
        return;
      }
      const cJson = (await cRes.json()) as { data: EvaluationCycle[] };
      const tJson = (await tRes.json()) as { data: TemplateItem[] };
      setCycles(cJson.data ?? []);
      setTemplates(tJson.data ?? []);
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const filteredCycles =
    filterMode === "all" ? cycles : cycles.filter((c) => c.mode === filterMode);

  async function createCycle(e: React.FormEvent) {
    e.preventDefault();
    setActionError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/evaluation-cycles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mode,
          templateId,
          ...(periodLabel.trim() ? { periodLabel: periodLabel.trim() } : {}),
        }),
      });
      if (!response.ok) {
        setActionError(await parseApiError(response));
        return;
      }
      setName("");
      setPeriodLabel("");
      await load();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function openCycle(id: string) {
    setActionError("");
    setBusyCycleId(id);
    try {
      const response = await fetch(`/api/evaluation-cycles/${id}/open`, {
        method: "POST",
      });
      if (!response.ok) {
        setActionError(await parseApiError(response));
        return;
      }
      await load();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Open failed");
    } finally {
      setBusyCycleId(null);
    }
  }

  async function closeCycle(id: string) {
    setActionError("");
    setBusyCycleId(id);
    try {
      const response = await fetch(`/api/evaluation-cycles/${id}/close`, {
        method: "POST",
      });
      if (!response.ok) {
        setActionError(await parseApiError(response));
        return;
      }
      await load();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Close failed");
    } finally {
      setBusyCycleId(null);
    }
  }

  const inputStyle =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

  if (loading) {
    return <p className="text-sm text-slate-600">Loading…</p>;
  }

  if (loadError) {
    return <p className="text-sm text-red-600">{loadError}</p>;
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        <h2 className="text-base font-semibold text-slate-900">How modes work</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <strong>{modeLabels.always_on}:</strong> {modeHelp.always_on}
          </li>
          <li>
            <strong>{modeLabels.periodic}:</strong> {modeHelp.periodic}
          </li>
        </ul>
        <p className="mt-2 text-xs text-slate-600">
          Open cycle = Publish (validate) the linked template. Close cycle = Recall (draft) the
          linked template.{" "}
          <Link className="font-medium text-blue-600 hover:underline" href="/templates">
            Manage templates
          </Link>
        </p>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">New evaluation cycle</h2>
        {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}
        <form className="grid gap-3 md:grid-cols-2" onSubmit={(e) => void createCycle(e)}>
          <label className="space-y-1 md:col-span-2">
            <span className="text-sm font-medium text-slate-700">Name</span>
            <input
              className={inputStyle}
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              placeholder="e.g. Q1 2026 manager review"
              required
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Cycle type</span>
            <select
              className={inputStyle}
              value={mode}
              onChange={(ev) => setMode(ev.target.value as EvaluationCycleMode)}
            >
              <option value="always_on">{modeLabels.always_on}</option>
              <option value="periodic">{modeLabels.periodic}</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Linked template</span>
            <select
              className={inputStyle}
              value={templateId}
              onChange={(ev) => setTemplateId(ev.target.value)}
              required
            >
              <option value="">Select template…</option>
              {templates.filter((i) => i.status === "active").map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.id}) — {t.status}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="text-sm font-medium text-slate-700">Period label (optional)</span>
            <input
              className={inputStyle}
              value={periodLabel}
              onChange={(ev) => setPeriodLabel(ev.target.value)}
              placeholder="e.g. January 2026"
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting || !templateId}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
            >
              {submitting ? "Creating…" : "Create cycle"}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Cycles</h2>
          <div className="flex flex-wrap gap-2">
            {(["all", "always_on", "periodic"] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={
                  filterMode === m
                    ? "rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                    : "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                }
                onClick={() => setFilterMode(m)}
              >
                {m === "all" ? "All" : modeLabels[m]}
              </button>
            ))}
          </div>
        </div>
        {filteredCycles.length === 0 ? (
          <p className="text-sm text-slate-600">No cycles in this filter yet.</p>
        ) : (
          <ul className="space-y-3">
            {filteredCycles.map((cycle) => {
              const tpl = templateById.get(cycle.templateId);
              const status = tpl?.status ?? "?";
              return (
                <li
                  key={cycle.id}
                  className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 md:flex-row md:flex-wrap md:items-center md:justify-between"
                >
                  <div>
                    <p className="font-medium text-slate-900">{cycle.name}</p>
                    <p className="text-xs text-slate-500">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5">
                        {modeLabels[cycle.mode]}
                      </span>
                      {cycle.periodLabel ? (
                        <span className="ml-2">Period: {cycle.periodLabel}</span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Template:{" "}
                      {tpl ? (
                        <>
                          {tpl.name}{" "}
                          <span className="text-slate-500">
                            (template <code className="text-xs">{cycle.templateId}</code>)
                          </span>
                        </>
                      ) : (
                        <code className="text-xs">{cycle.templateId}</code>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      Template status: <span className="font-medium text-slate-700">{status}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyCycleId === cycle.id}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                      onClick={() => cycle.id && void openCycle(cycle.id)}
                    >
                      Open cycle
                    </button>
                    <button
                      type="button"
                      disabled={busyCycleId === cycle.id}
                      className="rounded-lg border border-amber-700 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-50 disabled:opacity-50"
                      onClick={() => cycle.id && void closeCycle(cycle.id)}
                    >
                      Close cycle
                    </button>
                    <Link
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                      href={`/evaluations/${cycle.templateId}`}
                    >
                      Evaluate
                    </Link>
                    <Link
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                      href={`/templates/${cycle.templateId}/edit`}
                    >
                      Template detail
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
