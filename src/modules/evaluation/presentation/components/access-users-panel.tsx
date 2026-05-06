"use client";

import { useEffect, useMemo, useState } from "react";

interface AccessUser {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  buId?: string;
  divisionId?: string;
  positionId?: string;
  departmentId?: string;
  jobLevelId?: string;
}

interface OptionItem {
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

function labelById(items: OptionItem[], id?: string): string {
  if (!id) {
    return "-";
  }
  return items.find((x) => x.id === id)?.name ?? id;
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

export function AccessUsersPanel() {
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [businessUnits, setBusinessUnits] = useState<OptionItem[]>([]);
  const [divisions, setDivisions] = useState<DivisionRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [positions, setPositions] = useState<OptionItem[]>([]);
  const [jobLevels, setJobLevels] = useState<OptionItem[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedBuId, setSelectedBuId] = useState("");
  const [selectedDivisionId, setSelectedDivisionId] = useState("");
  const [positionId, setPositionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [jobLevelId, setJobLevelId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    const [u, b, v, d, p, j] = await Promise.all([
      fetch("/api/access/users"),
      fetch("/api/access/business-units"),
      fetch("/api/access/divisions"),
      fetch("/api/access/departments"),
      fetch("/api/access/positions"),
      fetch("/api/access/job-levels"),
    ]);
    if (!u.ok || !b.ok || !v.ok || !d.ok || !p.ok || !j.ok) {
      throw new Error("Failed to load access data");
    }
    const [uJson, bJson, vJson, dJson, pJson, jJson] = (await Promise.all([
      u.json(),
      b.json(),
      v.json(),
      d.json(),
      p.json(),
      j.json(),
    ])) as [
      { data?: AccessUser[] },
      { data?: OptionItem[] },
      { data?: DivisionRow[] },
      { data?: unknown[] },
      { data?: OptionItem[] },
      { data?: OptionItem[] },
    ];
    setUsers(uJson.data ?? []);
    setBusinessUnits(bJson.data ?? []);
    setDivisions(vJson.data ?? []);
    setDepartments((dJson.data ?? []).map(normalizeDepartment).filter((d): d is DepartmentRow => d !== null));
    setPositions(pJson.data ?? []);
    setJobLevels(jJson.data ?? []);
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadAll().catch((e: unknown) => {
        setError(e instanceof Error ? e.message : "Failed to load");
      });
    });
  }, []);

  const buById = new Map(businessUnits.map((b) => [b.id, b.name]));

  const filteredDepartments = useMemo(() => {
    let rows = [...departments];
    if (selectedBuId) {
      rows = rows.filter((d) => d.buId === selectedBuId);
    }
    if (selectedDivisionId) {
      rows = rows.filter((d) => d.divisionId === selectedDivisionId);
    }
    return rows;
  }, [departments, selectedBuId, selectedDivisionId]);

  const filteredDivisions = useMemo(() => {
    if (!selectedBuId) {
      return [...divisions];
    }
    return divisions.filter((d) => d.buId === selectedBuId);
  }, [divisions, selectedBuId]);

  function divisionLabel(id?: string): string {
    if (!id) {
      return "-";
    }
    const division = divisions.find((d) => d.id === id);
    if (!division) {
      return id;
    }
    return `${division.name}`;
  }

  function departmentOptionLabel(d: DepartmentRow): string {
    return `${d.name}`;
  }

  async function createUser() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/access/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          positionId,
          departmentId,
          jobLevelId,
        }),
      });
      if (!response.ok) {
        setError(await parseApiError(response));
        return;
      }
      setName("");
      setEmail("");
      setSelectedBuId("");
      setSelectedDivisionId("");
      setPositionId("");
      setDepartmentId("");
      setJobLevelId("");
      await loadAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Create failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Provision user</h2>
        <p className="text-xs text-slate-500">
          Choose BU, then division, then department. Users are stored with a department only;
          division and BU are derived from the selected department.
        </p>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="grid gap-3 md:grid-cols-2">
          <input
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={selectedBuId}
            onChange={(e) => {
              const next = e.target.value;
              setSelectedBuId(next);
              setSelectedDivisionId("");
              setDepartmentId("");
            }}
          >
            <option value="">Business unit…</option>
            {businessUnits.map((bu) => (
              <option key={bu.id} value={bu.id}>
                {bu.name}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={selectedDivisionId}
            onChange={(e) => {
              setSelectedDivisionId(e.target.value);
              setDepartmentId("");
            }}
          >
            <option value="">Division…</option>
            {filteredDivisions.map((division) => (
              <option key={division.id} value={division.id}>
                {divisionLabel(division.id)}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={positionId}
            onChange={(e) => setPositionId(e.target.value)}
            required
          >
            <option value="">Position…</option>
            {positions.map((pos) => (
              <option key={pos.id} value={pos.id}>
                {pos.name}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            required
          >
            <option value="">Department…</option>
            {[...filteredDepartments]
              .sort((a, b) => departmentOptionLabel(a).localeCompare(departmentOptionLabel(b)))
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {departmentOptionLabel(d)}
                </option>
              ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={jobLevelId}
            onChange={(e) => setJobLevelId(e.target.value)}
            required
          >
            <option value="">Job level (grade)…</option>
            {jobLevels.map((jl) => (
              <option key={jl.id} value={jl.id}>
                {jl.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={
            saving ||
            !name.trim() ||
            !email.trim() ||
            !positionId ||
            !departmentId ||
            !jobLevelId
          }
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          onClick={() => void createUser()}
        >
          {saving ? "Saving..." : "Create user"}
        </button>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Users</h2>
        <ul className="space-y-2">
          {users.map((user) => {
            const dept = departments.find((d) => d.id === user.departmentId);
            const deptLine = dept
              ? `${dept.buId ? buById.get(dept.buId) ?? dept.buId : "Unknown BU"} — ${dept.name}`
              : labelById(
                  departments.map((d) => ({ id: d.id, name: departmentOptionLabel(d) })),
                  user.departmentId
                );
            return (
              <li key={user.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="font-medium text-slate-900">{user.name}</p>
                <p className="text-slate-600">{user.email}</p>
                <p className="text-xs text-slate-500">
                  BU (from dept): {labelById(businessUnits, user.buId)} | Position:{" "}
                  {labelById(positions, user.positionId)} | Division:{" "}
                  {divisionLabel(user.divisionId ?? dept?.divisionId)} | Department: {deptLine} |
                  Job level: {labelById(jobLevels, user.jobLevelId)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
