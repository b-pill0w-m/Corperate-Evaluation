import { EmployeeMasterPanel } from "@/modules/evaluation/presentation/components/master-data/employee-master-panel";
import Link from "next/link";

export default function EmployeeMasterPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Employee master data</h1>
        <p className="mt-1 text-sm text-slate-600">
          Roles, positions, and job levels used when provisioning users. Organization
          structure lives under{" "}
          <Link href="/master-data" className="text-blue-700 underline hover:text-blue-900">
            Master data
          </Link>
          .
        </p>
      </div>
      <EmployeeMasterPanel />
    </main>
  );
}
