"use client";

import { useCallback, useEffect, useState } from "react";
import { parseApiError } from "./parse-api-error";

interface NameItem {
  id: string;
  name: string;
}

export function CrudSection({ title, apiBase }: { title: string; apiBase: string }) {
  const [items, setItems] = useState<NameItem[]>([]);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const load = useCallback(async () => {
    setError("");
    const response = await fetch(apiBase);
    if (!response.ok) {
      setError(await parseApiError(response));
      return;
    }
    const body = (await response.json()) as { data?: NameItem[] };
    setItems(body.data ?? []);
  }, [apiBase]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function createItem() {
    setError("");
    setBusyId("__create__");
    try {
      const response = await fetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setNewName("");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdit(id: string) {
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`${apiBase}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim() }),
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

  async function removeItem(id: string) {
    if (!globalThis.confirm(`Delete "${items.find((i) => i.id === id)?.name}"?`)) {
      return;
    }
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`${apiBase}/${encodeURIComponent(id)}`, {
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
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button
          type="button"
          disabled={busyId !== null || !newName.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          onClick={() => void createItem()}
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
                <span className="font-medium text-slate-800">{item.name}</span>
                <code className="text-xs text-slate-500">{item.id}</code>
                <div className="ml-auto flex gap-1">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-slate-300 px-2 py-1 text-xs disabled:opacity-50"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditName(item.name);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                    onClick={() => void removeItem(item.id)}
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
