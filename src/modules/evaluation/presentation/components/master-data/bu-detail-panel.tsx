"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { parseApiError } from "./parse-api-error";

interface DivisionRow {
  id: string;
  name: string;
  buId: string;
}

interface DepartmentRow {
  id: string;
  name: string;
  divisionId: string;
}

interface BuDetailPanelProps {
  buId: string;
  buName: string;
}

export function BuDetailPanel({ buId, buName }: BuDetailPanelProps) {
  const [divisions, setDivisions] = useState<DivisionRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>("");
  const [newDivisionName, setNewDivisionName] = useState("");
  const [newDepartmentName, setNewDepartmentName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    const [divRes, deptRes] = await Promise.all([
      fetch("/api/access/divisions"),
      fetch("/api/access/departments"),
    ]);
    if (!divRes.ok) {
      setError(await parseApiError(divRes));
      return;
    }
    if (!deptRes.ok) {
      setError(await parseApiError(deptRes));
      return;
    }
    const [divBody, deptBody] = (await Promise.all([divRes.json(), deptRes.json()])) as [
      { data?: DivisionRow[] },
      { data?: DepartmentRow[] },
    ];
    const filteredDivisions = (divBody.data ?? []).filter((d) => d.buId === buId);
    setDivisions(filteredDivisions);
    setDepartments(deptBody.data ?? []);
    if (!filteredDivisions.some((d) => d.id === selectedDivisionId)) {
      // Important UX: admin must explicitly click a division before managing departments.
      setSelectedDivisionId("");
    }
  }, [buId, selectedDivisionId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const departmentsInSelectedDivision = useMemo(
    () => departments.filter((d) => d.divisionId === selectedDivisionId),
    [departments, selectedDivisionId]
  );

  async function addDivision() {
    setBusy("create-division");
    setError("");
    try {
      const response = await fetch("/api/access/divisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDivisionName.trim(), buId }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setNewDivisionName("");
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function removeDivision(id: string) {
    setBusy(`delete-division-${id}`);
    setError("");
    try {
      const response = await fetch(`/api/access/divisions/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function addDepartment() {
    if (!selectedDivisionId) {
      return;
    }
    setBusy("create-department");
    setError("");
    try {
      const response = await fetch("/api/access/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDepartmentName.trim(), divisionId: selectedDivisionId }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setNewDepartmentName("");
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function removeDepartment(id: string) {
    setBusy(`delete-department-${id}`);
    setError("");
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
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">{buName}</h3>
        <p className="text-xs text-slate-500">
          BU ID: <code>{buId}</code>
        </p>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Divisions</p>
        <p className="text-sm text-slate-600">
          Select a division below to view and manage departments under it.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Division name"
            value={newDivisionName}
            onChange={(e) => setNewDivisionName(e.target.value)}
          />
          <button
            type="button"
            disabled={busy !== null || !newDivisionName.trim()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            onClick={() => void addDivision()}
          >
            Add division
          </button>
        </div>
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {divisions.map((division) => (
            <li key={division.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <button
                type="button"
                className={`text-left ${
                  selectedDivisionId === division.id ? "font-semibold text-slate-900" : "text-slate-700"
                }`}
                onClick={() => setSelectedDivisionId(division.id)}
              >
                {division.name}
                <span className="ml-2 text-xs text-slate-500">
                  ({departments.filter((d) => d.divisionId === division.id).length} depts)
                </span>
              </button>
              <button
                type="button"
                disabled={busy !== null}
                className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                onClick={() => void removeDivision(division.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Departments</p>
        {!selectedDivisionId ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            Select a division first. Departments will appear here after you click a division above.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <input
                className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Department name"
                value={newDepartmentName}
                onChange={(e) => setNewDepartmentName(e.target.value)}
              />
              <button
                type="button"
                disabled={busy !== null || !newDepartmentName.trim()}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                onClick={() => void addDepartment()}
              >
                Add department
              </button>
            </div>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {departmentsInSelectedDivision.map((dept) => (
                <li key={dept.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="text-slate-800">{dept.name}</span>
                  <button
                    type="button"
                    disabled={busy !== null}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                    onClick={() => void removeDepartment(dept.id)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
