import { AdminSidebar } from "@/components/admin-sidebar";
import { getCurrentUser } from "@/modules/evaluation/application/services/auth-context.service";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  try {
    await getCurrentUser({ requireAuth: true });
  } catch {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminSidebar />
      <div className="flex min-h-0 flex-1 flex-col md:min-h-screen">
        <div className="flex-1 overflow-auto bg-slate-50/80">{children}</div>
      </div>
    </div>
  );
}
