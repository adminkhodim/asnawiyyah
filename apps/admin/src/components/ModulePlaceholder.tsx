"use client";

import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { findNavItemById } from "@/config/navigation";

export default function ModulePlaceholderPage({
  moduleId,
}: {
  moduleId: string;
}) {
  const item = findNavItemById(moduleId);

  return (
    <AdminShell
      title={item?.label || "Modul Administrasi"}
      subtitle={item?.description || "Modul sedang disiapkan pada fase migrasi berikutnya."}
    >
      <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
          <Construction className="h-7 w-7" />
        </div>
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          {item?.phase || "Dalam Pengembangan"}
        </span>
        <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
          Modul {item?.label || moduleId}
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {item?.description ||
            "Modul ini dijadwalkan untuk dimigrasi dari portal lama pada fase berikutnya."}
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Dashboard Utama</span>
          </Link>
        </div>
      </div>
    </AdminShell>
  );
}
