"use client";

import { CrudSection } from "./crud-name-section";
import { JobLevelsSection } from "./job-levels-section";

export function EmployeeMasterPanel() {
  return (
    <div className="space-y-12">
      <section id="employee" className="space-y-6" aria-labelledby="employee-heading">
        <div>
          <h2 id="employee-heading" className="text-xl font-semibold text-slate-900">
            Employee
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Reference data for people and user provisioning: access roles, titles, and grades.
          </p>
        </div>
        <div className="space-y-8">
          <CrudSection title="Roles" apiBase="/api/access/roles" />
          <CrudSection title="Positions" apiBase="/api/access/positions" />
          <JobLevelsSection />
        </div>
      </section>
    </div>
  );
}
