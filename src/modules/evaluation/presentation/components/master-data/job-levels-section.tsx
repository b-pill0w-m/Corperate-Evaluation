"use client";

import { useEffect, useState } from "react";
import { parseApiError } from "./parse-api-error";

interface JobLevelRow {
  id: string;
  name: string;
  rank: number;
}

export function JobLevelsSection() {
  const [items, setItems] = useState<JobLevelRow[]>([]);
  const [newName, setNewName] = useState("");
  const [newRank, setNewRank] = useState(0);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRank, setEditRank] = useState(0);

  async function load() {
    setError("");
    const response = await fetch("/api/access/job-levels");
    if (!response.ok) {
      setError(await parseApiError(response));
      return;
    }
    const body = (await response.json()) as { data?: JobLevelRow[] };
    setItems(body.data ?? []);
  }

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  async function createLevel() {
    setError("");
    setBusyId("__create__");
    try {
      const response = await fetch("/api/access/job-levels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), rank: newRank }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setNewName("");
      setNewRank(0);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdit(id: string) {
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`/api/access/job-levels/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), rank: editRank }),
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

  async function removeLevel(id: string) {
    if (!globalThis.confirm(`Delete job level "${items.find((i) => i.id === id)?.name}"?`)) {
      return;
    }
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`/api/access/job-levels/${encodeURIComponent(id)}`, {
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
      <h3 className="text-lg font-semibold text-slate-900">Job levels (grade)</h3>
      <p className="text-sm text-slate-600">
        Career / pay grade (e.g. L1–L3, M1). Sort order uses rank (lower first).
      </p>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          type="number"
          className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          title="Rank"
          value={newRank}
          onChange={(e) => setNewRank(Number(e.target.value))}
        />
        <button
          type="button"
          disabled={busyId !== null || !newName.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          onClick={() => void createLevel()}
        >
          Add
        </button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {items.map((item) => (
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
                <input
                  type="number"
                  className="w-20 rounded border border-slate-300 px-2 py-1 text-sm"
                  value={editRank}
                  onChange={(e) => setEditRank(Number(e.target.value))}
                />
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busyId !== null || !editName.trim()}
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
                <span className="font-medium text-slate-800">
                  {item.name}{" "}
                  <span className="font-normal text-slate-500">(rank {item.rank})</span>
                </span>
                <code className="text-xs text-slate-500">{item.id}</code>
                <div className="ml-auto flex gap-1">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-slate-300 px-2 py-1 text-xs disabled:opacity-50"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditName(item.name);
                      setEditRank(item.rank);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                    onClick={() => void removeLevel(item.id)}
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
