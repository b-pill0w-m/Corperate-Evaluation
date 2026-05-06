"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EvaluationTemplate } from "../../domain/types";
import { ConfirmModal } from "./confirm-modal";

async function parseApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

interface TemplatePublishPanelProps {
  templateId: string;
}

interface AccessOption {
  id: string;
  name: string;
}

interface DepartmentRow {
  id: string;
  name: string;
  buId?: string;
}

function normalizeDepartment(raw: unknown): DepartmentRow | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const row = raw as Record<string, unknown>;
  const idValue = row.id ?? row._id;
  if (idValue == null || String(idValue).trim() === "") {
    return null;
  }
  const nameValue = typeof row.name === "string" ? row.name.trim() : "";
  const buIdValue =
    typeof row.buId === "string"
      ? row.buId.trim()
      : typeof row.businessUnitId === "string"
        ? row.businessUnitId.trim()
        : "";
  return {
    id: String(idValue),
    name: nameValue || "Unnamed department",
    buId: buIdValue || undefined,
  };
}

export function TemplatePublishPanel({ templateId }: TemplatePublishPanelProps) {
  const [template, setTemplate] = useState<EvaluationTemplate | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [recalling, setRecalling] = useState(false);
  const [recallConfirmOpen, setRecallConfirmOpen] = useState(false);

  const [users, setUsers] = useState<AccessOption[]>([]);
  const [roles, setRoles] = useState<AccessOption[]>([]);
  const [businessUnits, setBusinessUnits] = useState<AccessOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);

  const [audienceUserIds, setAudienceUserIds] = useState<string[]>([]);
  const [audienceRoleIds, setAudienceRoleIds] = useState<string[]>([]);
  const [audienceBuIds, setAudienceBuIds] = useState<string[]>([]);
  const [audienceDepartmentIds, setAudienceDepartmentIds] = useState<string[]>([]);

  const buById = useMemo(() => new Map(businessUnits.map((b) => [b.id, b.name])), [businessUnits]);

  const sortedDepartments = useMemo(() => {
    return [...departments].sort((a, b) => {
      const buA = (a.buId ? buById.get(a.buId) ?? a.buId : "Unknown BU");
      const buB = (b.buId ? buById.get(b.buId) ?? b.buId : "Unknown BU");
      const c = buA.localeCompare(buB);
      return c !== 0 ? c : a.name.localeCompare(b.name);
    });
  }, [departments, buById]);

  const loadTemplate = useCallback(async () => {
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
      setTemplate(t);
      setAudienceUserIds(t.audience?.userIds ?? []);
      setAudienceRoleIds(t.audience?.roleIds ?? []);
      setAudienceBuIds(t.audience?.buIds ?? []);
      setAudienceDepartmentIds(t.audience?.departmentIds ?? []);
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadTemplate();
    });
  }, [loadTemplate]);

  useEffect(() => {
    queueMicrotask(() => {
      void Promise.all([
        fetch("/api/access/users"),
        fetch("/api/access/roles"),
        fetch("/api/access/business-units"),
        fetch("/api/access/departments"),
      ])
        .then(async ([uRes, rRes, bRes, dRes]) => {
          if (!uRes.ok || !rRes.ok || !bRes.ok || !dRes.ok) {
            throw new Error("Failed to load directories");
          }
          const [uJson, rJson, bJson, dJson] = (await Promise.all([
            uRes.json(),
            rRes.json(),
            bRes.json(),
            dRes.json(),
          ])) as [
            { data?: AccessOption[] },
            { data?: AccessOption[] },
            { data?: AccessOption[] },
            { data?: DepartmentRow[] },
          ];
          setUsers(uJson.data ?? []);
          setRoles(rJson.data ?? []);
          setBusinessUnits(bJson.data ?? []);
          setDepartments((dJson.data ?? []).map(normalizeDepartment).filter((d): d is DepartmentRow => d !== null));
        })
        .catch(() => {
          setActionError("Failed to load master data for publishing.");
        });
    });
  }, []);

  const readOnly = template?.status === "active";
  const hasAudienceSelection =
    audienceUserIds.length > 0 ||
    audienceRoleIds.length > 0 ||
    audienceBuIds.length > 0 ||
    audienceDepartmentIds.length > 0;

  function toggleSelection(
    id: string,
    selected: string[],
    setSelected: (next: string[]) => void
  ) {
    setSelected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  function labelById(items: AccessOption[], id: string): string {
    return items.find((x) => x.id === id)?.name ?? id;
  }

  function departmentLabel(id: string): string {
    const d = departments.find((x) => x.id === id);
    if (!d) {
      return id;
    }
    const bu = d.buId ? buById.get(d.buId) ?? d.buId : "Unknown BU";
    return `${bu} — ${d.name}`;
  }

  async function publish() {
    if (readOnly || !template) {
      return;
    }
    setActionError("");
    setPublishing(true);
    try {
      const response = await fetch(`/api/templates/${templateId}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience: {
            userIds: audienceUserIds,
            roleIds: audienceRoleIds,
            buIds: audienceBuIds,
            departmentIds: audienceDepartmentIds,
          },
        }),
      });
      if (!response.ok) {
        setActionError(await parseApiError(response));
        return;
      }
      const body = (await response.json()) as { data: EvaluationTemplate };
      setTemplate(body.data);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Publish failed");
    } finally {
      setPublishing(false);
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
      setTemplate(body.data);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Recall failed");
    } finally {
      setRecalling(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-600">Loading…</p>;
  }

  if (loadError || !template) {
    return <p className="text-sm text-red-600">{loadError || "Not found"}</p>;
  }

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={recallConfirmOpen}
        title="Recall this template?"
        message="Evaluators will not be able to submit until you publish again with a scope."
        confirmLabel="Recall"
        cancelLabel="Cancel"
        confirmVariant="danger"
        onCancel={() => setRecallConfirmOpen(false)}
        onConfirm={() => void executeRecall()}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-900">{template.name}</p>
          <p className="text-xs text-slate-500">
            Template ID: <code className="rounded bg-slate-100 px-1">{templateId}</code>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            className="text-sm font-medium text-blue-600 hover:underline"
            href={`/templates/${templateId}/edit`}
          >
            Template detail
          </Link>
          <Link className="text-sm font-medium text-blue-600 hover:underline" href="/templates">
            All templates
          </Link>
        </div>
      </div>

      {readOnly ? (
        <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <p className="flex flex-wrap items-center gap-2">
            <span>Status:</span>
            <span className="rounded bg-amber-200/80 px-2 py-0.5 text-xs font-semibold uppercase">
              active
            </span>
          </p>
          <p>
            This evaluation is live. Recall to change scope, or open the form for submissions.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
          Choose who can submit: business units (all departments in those BUs), specific
          departments, and/or individual users and roles. At least one scope is required to publish.
        </div>
      )}

      {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}

      {readOnly ? (
        <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Current publish scope</h2>
          <ul className="space-y-2 text-sm text-slate-700">
            <li>
              <span className="font-medium text-slate-800">Business units: </span>
              {audienceBuIds.length === 0
                ? "—"
                : audienceBuIds.map((id) => labelById(businessUnits, id)).join(", ")}
            </li>
            <li>
              <span className="font-medium text-slate-800">Departments: </span>
              {audienceDepartmentIds.length === 0
                ? "—"
                : audienceDepartmentIds.map((id) => departmentLabel(id)).join("; ")}
            </li>
            <li>
              <span className="font-medium text-slate-800">Users: </span>
              {audienceUserIds.length === 0
                ? "—"
                : audienceUserIds.map((id) => labelById(users, id)).join(", ")}
            </li>
            <li>
              <span className="font-medium text-slate-800">Roles: </span>
              {audienceRoleIds.length === 0
                ? "—"
                : audienceRoleIds.map((id) => labelById(roles, id)).join(", ")}
            </li>
          </ul>
          <p className="text-xs text-slate-500">
            Access matches if the evaluator&apos;s department is included, or their department&apos;s
            business unit is selected, or they are listed by user/role.
          </p>
        </section>
      ) : (
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Publish scope</h2>

          <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Business units
            </p>
            <p className="text-xs text-slate-600">
              Includes everyone whose department sits under the selected business unit.
            </p>
            <div className="flex flex-wrap gap-3">
              {businessUnits.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={audienceBuIds.includes(item.id)}
                    onChange={() => toggleSelection(item.id, audienceBuIds, setAudienceBuIds)}
                  />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Departments
            </p>
            <p className="text-xs text-slate-600">
              Narrow scope to specific departments (optional if business units already cover them).
            </p>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {sortedDepartments.map((d) => (
                <label key={d.id} className="flex items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={audienceDepartmentIds.includes(d.id)}
                    onChange={() =>
                      toggleSelection(d.id, audienceDepartmentIds, setAudienceDepartmentIds)
                    }
                  />
                  <span>
                    {d.buId ? buById.get(d.buId) ?? d.buId : "Unknown BU"} —{" "}
                    {d.name || "Unnamed department"}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-6 border-t border-slate-100 pt-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                Users (optional)
              </p>
              <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                {users.map((item) => (
                  <label key={item.id} className="flex items-center gap-2 text-sm text-slate-800">
                    <input
                      type="checkbox"
                      checked={audienceUserIds.includes(item.id)}
                      onChange={() =>
                        toggleSelection(item.id, audienceUserIds, setAudienceUserIds)
                      }
                    />
                    <span>{item.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                Roles (optional)
              </p>
              {roles.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={audienceRoleIds.includes(item.id)}
                    onChange={() =>
                      toggleSelection(item.id, audienceRoleIds, setAudienceRoleIds)
                    }
                  />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {readOnly ? (
          <>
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
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={publishing || !hasAudienceSelection}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-50"
              onClick={() => void publish()}
            >
              {publishing ? "Publishing…" : "Publish evaluation"}
            </button>
            <Link
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
              href={`/evaluations/${templateId}`}
            >
              Preview form
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
