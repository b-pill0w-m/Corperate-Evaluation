"use client";

import { useCallback, useEffect, useState } from "react";
import { parseApiError } from "./parse-api-error";

interface BusinessUnitRow {
  id: string;
  name: string;
}

interface DepartmentRow {
  id: string;
  name: string;
  divisionId: string;
  buId?: string;
}

interface DivisionRow {
  id: string;
  name: string;
  buId: string;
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
  const buIdRaw = typeof row.buId === "string" ? row.buId.trim() : "";
  const divisionIdRaw = typeof row.divisionId === "string" ? row.divisionId.trim() : "";
  if (!divisionIdRaw) {
    return null;
  }
  return {
    id: String(idValue),
    name: typeof row.name === "string" && row.name.trim() ? row.name.trim() : "Unnamed department",
    divisionId: divisionIdRaw,
    buId: buIdRaw && buIdRaw !== "undefined" ? buIdRaw : undefined,
  };
}

export function DepartmentsSection() {
  const [businessUnits, setBusinessUnits] = useState<BusinessUnitRow[]>([]);
  const [divisions, setDivisions] = useState<DivisionRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [newName, setNewName] = useState("");
  const [newDivisionId, setNewDivisionId] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDivisionId, setEditDivisionId] = useState("");

  const load = useCallback(async () => {
    setError("");
    const [buRes, divRes, dRes] = await Promise.all([
      fetch("/api/access/business-units"),
      fetch("/api/access/divisions"),
      fetch("/api/access/departments"),
    ]);
    if (!buRes.ok) {
      setError(await parseApiError(buRes));
      return;
    }
    if (!divRes.ok) {
      setError(await parseApiError(divRes));
      return;
    }
    if (!dRes.ok) {
      setError(await parseApiError(dRes));
      return;
    }
    const [buBody, divBody, dBody] = (await Promise.all([
      buRes.json(),
      divRes.json(),
      dRes.json(),
    ])) as [
      { data?: BusinessUnitRow[] },
      { data?: DivisionRow[] },
      { data?: unknown[] },
    ];
    setBusinessUnits(buBody.data ?? []);
    setDivisions(divBody.data ?? []);
    setDepartments((dBody.data ?? []).map(normalizeDepartment).filter((d): d is DepartmentRow => d !== null));
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  function buLabel(id?: string): string {
    if (!id) {
      return "Unknown BU";
    }
    return businessUnits.find((b) => b.id === id)?.name ?? id;
  }

  function divisionLabel(id: string): string {
    const division = divisions.find((d) => d.id === id);
    if (!division) {
      return id;
    }
    return `${buLabel(division.buId)} — ${division.name}`;
  }

  function departmentHierarchyLabel(item: DepartmentRow): string {
    return `${divisionLabel(item.divisionId)} — ${item.name}`;
  }

  async function createDepartment() {
    setError("");
    setBusyId("__create__");
    try {
      const response = await fetch("/api/access/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), divisionId: newDivisionId.trim() }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setNewName("");
      setNewDivisionId("");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdit(id: string) {
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`/api/access/departments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), divisionId: editDivisionId.trim() }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setEditingId(null);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function removeDepartment(id: string) {
    const row = departments.find((d) => d.id === id);
    if (!globalThis.confirm(`Delete department "${row?.name}"?`)) {
      return;
    }
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`/api/access/departments/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Departments</h3>
      <p className="text-sm text-slate-600">
        Each user belongs to exactly one department. Departments now belong to a division, and BU
        is derived through that division.
      </p>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Department name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <select
          className="min-w-[10rem] rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={newDivisionId}
          onChange={(e) => setNewDivisionId(e.target.value)}
        >
          <option value="">Division…</option>
          {divisions.map((division) => (
            <option key={division.id} value={division.id}>
              {divisionLabel(division.id)}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busyId !== null || !newName.trim() || !newDivisionId.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          onClick={() => void createDepartment()}
        >
          Add
        </button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {departments.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
          >
            {editingId === item.id ? (
              <>
                <input
                  className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-sm"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
                <select
                  className="rounded border border-slate-300 px-2 py-1 text-sm"
                  value={editDivisionId}
                  onChange={(e) => setEditDivisionId(e.target.value)}
                >
                  {divisions.map((division) => (
                    <option key={division.id} value={division.id}>
                      {divisionLabel(division.id)}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busyId !== null || !editName.trim() || !editDivisionId.trim()}
                    className="rounded bg-emerald-700 px-2 py-1 text-xs text-white disabled:opacity-50"
                    onClick={() => void saveEdit(item.id)}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="rounded border border-slate-300 px-2 py-1 text-xs"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-slate-800">{item.name}</span>
                  <span className="ml-2 text-slate-500">· {departmentHierarchyLabel(item)}</span>
                  <code className="ml-2 text-xs text-slate-500">{item.id}</code>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-slate-300 px-2 py-1 text-xs disabled:opacity-50"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditName(item.name);
                      setEditDivisionId(item.divisionId);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                    onClick={() => void removeDepartment(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
