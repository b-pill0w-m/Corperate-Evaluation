import { MasterDataPanel } from "@/modules/evaluation/presentation/components/master-data/master-data-panel";
import Link from "next/link";

export default function MasterDataPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Master data</h1>
        <p className="mt-1 text-sm text-slate-600">
          Organization structure:{" "}
          <a href="#organize" className="text-blue-700 underline hover:text-blue-900">
            Organize
          </a>{" "}
          (business units, divisions, and departments). People-related masters (roles, positions,
          job levels) are on{" "}
          <Link href="/employee-master" className="text-blue-700 underline hover:text-blue-900">
            Employee master data
          </Link>
          .
        </p>
      </div>
      <MasterDataPanel />
    </main>
  );
}
