"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";

const navLinkBase =
  "block rounded-md px-3 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";

const sectionLabel =
  "px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 first:pt-0";

function navLinkClass(active: boolean) {
  return `${navLinkBase} ${
    active
      ? "bg-slate-100 font-medium text-slate-900"
      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
  }`;
}

function subLinkClass(active: boolean) {
  return `${navLinkBase} pl-6 text-slate-600 ${
    active
      ? "bg-slate-100 font-medium text-slate-900"
      : "hover:bg-slate-50 hover:text-slate-900"
  }`;
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const isInbox = pathname === "/";
  const isTemplateEdit =
    pathname.startsWith("/templates/") && pathname.endsWith("/edit");
  const isTemplatePublish =
    pathname.startsWith("/templates/") && pathname.endsWith("/publish");
  const manageTemplatesActive =
    pathname === "/templates" || isTemplateEdit || isTemplatePublish;
  const createTemplateActive = pathname === "/templates/new";
  const usersActive = pathname === "/users";
  const masterDataActive =
    pathname === "/master-data" || pathname.startsWith("/master-data/");
  const employeeMasterActive = pathname === "/employee-master";

  return (
    <nav
      className="flex flex-1 flex-col overflow-y-auto px-3 py-4"
      aria-label="Admin navigation"
    >
      <Link
        href="/"
        className={navLinkClass(isInbox)}
        aria-current={isInbox ? "page" : undefined}
        onClick={onNavigate}
      >
        Inbox
      </Link>

      <p className={sectionLabel}>Templates</p>
      <Link
        href="/templates"
        className={subLinkClass(manageTemplatesActive)}
        aria-current={manageTemplatesActive ? "page" : undefined}
        onClick={onNavigate}
      >
        Manage templates
      </Link>
      <Link
        href="/templates/new"
        className={subLinkClass(createTemplateActive)}
        aria-current={createTemplateActive ? "page" : undefined}
        onClick={onNavigate}
      >
        Create template
      </Link>

      <p className={sectionLabel}>Access</p>
      <Link
        href="/users"
        className={subLinkClass(usersActive)}
        aria-current={usersActive ? "page" : undefined}
        onClick={onNavigate}
      >
        Users
      </Link>
      <Link
        href="/master-data"
        className={subLinkClass(masterDataActive)}
        aria-current={masterDataActive ? "page" : undefined}
        onClick={onNavigate}
      >
       Company Master data
      </Link>
      <Link
        href="/employee-master"
        className={subLinkClass(employeeMasterActive)}
        aria-current={employeeMasterActive ? "page" : undefined}
        onClick={onNavigate}
      >
        Employee master data
      </Link>
    </nav>
  );
}

export function AdminSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelId = useId();
  const router = useRouter();

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    closeMobile();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 md:hidden">
        <Link
          href="/"
          className="truncate text-base font-semibold text-slate-900"
          onClick={closeMobile}
        >
          Evaluation System
        </Link>
        <button
          type="button"
          className="inline-flex rounded-md p-2 text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? (
            <span className="text-lg leading-none" aria-hidden>
              ✕
            </span>
          ) : (
            <span className="flex flex-col gap-1.5" aria-hidden>
              <span className="block h-0.5 w-5 rounded bg-slate-700" />
              <span className="block h-0.5 w-5 rounded bg-slate-700" />
              <span className="block h-0.5 w-5 rounded bg-slate-700" />
            </span>
          )}
        </button>
      </div>

      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
          aria-label="Close menu"
          onClick={closeMobile}
        />
      ) : null}

      <aside
        id={panelId}
        className={`fixed bottom-0 left-0 top-0 z-50 flex w-64 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-lg transition-transform duration-200 md:static md:z-auto md:max-w-none md:flex-1 md:translate-x-0 md:shadow-none md:border-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="hidden shrink-0 border-b border-slate-200 px-4 py-4 md:block">
          <Link
            href="/"
            className="block truncate text-base font-semibold text-slate-900 hover:text-blue-700"
          >
            Evaluation System
          </Link>
        </div>
        <SidebarNav onNavigate={closeMobile} />
        <div className="border-t border-slate-200 p-3">
          <button
            type="button"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => void logout()}
          >
            Log out
          </button>
        </div>
      </aside>
    </div>
  );
}
