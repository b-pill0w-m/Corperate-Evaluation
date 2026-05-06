"use client";

import { useCallback, useEffect, useState } from "react";
import { parseApiError } from "./parse-api-error";

interface BusinessUnitRow {
  id: string;
  name: string;
}

interface DivisionRow {
  id: string;
  name: string;
  buId: string;
}

export function DivisionsSection() {
  const [businessUnits, setBusinessUnits] = useState<BusinessUnitRow[]>([]);
  const [divisions, setDivisions] = useState<DivisionRow[]>([]);
  const [newName, setNewName] = useState("");
  const [newBuId, setNewBuId] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editBuId, setEditBuId] = useState("");

  const buLabel = useCallback(
    (id: string) => businessUnits.find((b) => b.id === id)?.name ?? id,
    [businessUnits]
  );

  const load = useCallback(async () => {
    setError("");
    const [buRes, divRes] = await Promise.all([
      fetch("/api/access/business-units"),
      fetch("/api/access/divisions"),
    ]);
    if (!buRes.ok) {
      setError(await parseApiError(buRes));
      return;
    }
    if (!divRes.ok) {
      setError(await parseApiError(divRes));
      return;
    }
    const [buBody, divBody] = (await Promise.all([buRes.json(), divRes.json()])) as [
      { data?: BusinessUnitRow[] },
      { data?: DivisionRow[] },
    ];
    setBusinessUnits(buBody.data ?? []);
    setDivisions(divBody.data ?? []);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function createDivision() {
    setError("");
    setBusyId("__create__");
    try {
      const response = await fetch("/api/access/divisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), buId: newBuId.trim() }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setNewName("");
      setNewBuId("");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdit(id: string) {
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`/api/access/divisions/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), buId: editBuId.trim() }),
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

  async function removeDivision(id: string) {
    const row = divisions.find((d) => d.id === id);
    if (!globalThis.confirm(`Delete division "${row?.name}"?`)) {
      return;
    }
    setError("");
    setBusyId(id);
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
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Divisions</h3>
      <p className="text-sm text-slate-600">
        Divisions are under business units and above departments in the organization hierarchy.
      </p>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Division name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <select
          className="min-w-[10rem] rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={newBuId}
          onChange={(e) => setNewBuId(e.target.value)}
        >
          <option value="">Business unit…</option>
          {businessUnits.map((bu) => (
            <option key={bu.id} value={bu.id}>
              {bu.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busyId !== null || !newName.trim() || !newBuId.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          onClick={() => void createDivision()}
        >
          Add
        </button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {divisions.map((item) => (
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
                  value={editBuId}
                  onChange={(e) => setEditBuId(e.target.value)}
                >
                  {businessUnits.map((bu) => (
                    <option key={bu.id} value={bu.id}>
                      {bu.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busyId !== null || !editName.trim() || !editBuId.trim()}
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
                  <span className="ml-2 text-slate-500">· {buLabel(item.buId)}</span>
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
                      setEditBuId(item.buId);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                    onClick={() => void removeDivision(item.id)}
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
