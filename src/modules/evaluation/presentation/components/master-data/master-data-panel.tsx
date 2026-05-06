"use client";

import { useCallback, useEffect, useState } from "react";
import { parseApiError } from "./parse-api-error";
import { BuDetailPanel } from "./bu-detail-panel";

interface BusinessUnitRow {
  id: string;
  name: string;
}

export function MasterDataPanel() {
  const [items, setItems] = useState<BusinessUnitRow[]>([]);
  const [selectedBuId, setSelectedBuId] = useState("");
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const selectedBu = items.find((x) => x.id === selectedBuId) ?? null;

  const load = useCallback(async () => {
    setError("");
    const response = await fetch("/api/access/business-units");
    if (!response.ok) {
      setError(await parseApiError(response));
      return;
    }
    const body = (await response.json()) as { data?: BusinessUnitRow[] };
    const rows = body.data ?? [];
    setItems(rows);
    if (rows.length > 0 && !rows.some((x) => x.id === selectedBuId)) {
      setSelectedBuId(rows[0]?.id ?? "");
    }
  }, [selectedBuId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function createItem() {
    setError("");
    setBusyId("__create__");
    try {
      const response = await fetch("/api/access/business-units", {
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

  async function removeItem(id: string) {
    setError("");
    setBusyId(id);
    try {
      const response = await fetch(`/api/access/business-units/${encodeURIComponent(id)}`, {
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
    <div className="space-y-12">
      <section id="organize" className="space-y-6" aria-labelledby="organize-heading">
        <div>
          <h2 id="organize-heading" className="text-xl font-semibold text-slate-900">
            Organize
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Business units, divisions, and departments define where people sit. Each user is
            assigned to one department; division and business unit are derived from that department
            for publishing and access.
          </p>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">Business units</h3>
            <div className="flex gap-2">
              <input
                type="text"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Business unit name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <button
                type="button"
                disabled={busyId !== null || !newName.trim()}
                className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                onClick={() => void createItem()}
              >
                Add
              </button>
            </div>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <button
                    type="button"
                    className={`min-w-0 flex-1 truncate text-left ${
                      selectedBuId === item.id
                        ? "font-semibold text-slate-900"
                        : "text-slate-700"
                    }`}
                    onClick={() => setSelectedBuId(item.id)}
                  >
                    {item.name}
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                    onClick={() => void removeItem(item.id)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <div>
            {selectedBu ? (
              <BuDetailPanel buId={selectedBu.id} buName={selectedBu.name} />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                Select a business unit to manage divisions and departments.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
