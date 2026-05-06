import { AccessUsersPanel } from "@/modules/evaluation/presentation/components/access-users-panel";

export default function UsersPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Users & Access</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manager vs employee access is derived from the position (Director and Manager → manager;
          Staff → employee).
        </p>
      </div>
      <AccessUsersPanel />
    </main>
  );
}
