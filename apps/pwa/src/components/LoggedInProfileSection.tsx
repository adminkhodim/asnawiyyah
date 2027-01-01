"use client";

import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  GraduationCap,
  Images,
  Landmark,
  Layers,
  LogOut,
  Newspaper,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import type { PwaSession } from "@/components/AuthModals";

const ADMIN_MODULES = [
  { label: "Berita", path: "/berita", Icon: Newspaper, cls: "bg-sky-50 text-sky-600" },
  { label: "Banner", path: "/banner", Icon: Images, cls: "bg-amber-50 text-amber-600" },
  { label: "Notif", path: "/notifikasi", Icon: Bell, cls: "bg-rose-50 text-rose-600" },
  { label: "Santri", path: "/santri", Icon: Users, cls: "bg-emerald-50 text-emerald-700" },
  { label: "Perpul", path: "/perpulangan", Icon: ClipboardList, cls: "bg-indigo-50 text-indigo-600" },
  { label: "Disiplin", path: "/kedisiplinan", Icon: ShieldCheck, cls: "bg-orange-50 text-orange-600" },
  { label: "Wali", path: "/wali-santri", Icon: UserCheck, cls: "bg-teal-50 text-teal-700" },
  { label: "Pegawai", path: "/pegawai", Icon: Users, cls: "bg-purple-50 text-purple-600" },
  { label: "Tahfidz", path: "/tahfidz", Icon: BookOpen, cls: "bg-emerald-50 text-emerald-700" },
  { label: "Evaluasi", path: "/tahfidz-evaluasi", Icon: FileText, cls: "bg-sky-50 text-sky-600" },
  { label: "Keaktifan", path: "/keaktifan-asatidz", Icon: CheckCircle2, cls: "bg-blue-50 text-blue-600" },
  { label: "Izin", path: "/izin-asatidz", Icon: ClipboardList, cls: "bg-amber-50 text-amber-700" },
  { label: "PSB", path: "/ppdb", Icon: GraduationCap, cls: "bg-indigo-50 text-indigo-600" },
  { label: "Galeri", path: "/galeri", Icon: Images, cls: "bg-purple-50 text-purple-600" },
  { label: "Program", path: "/program", Icon: Layers, cls: "bg-teal-50 text-teal-700" },
  { label: "Unit", path: "/unit-kegiatan", Icon: Users, cls: "bg-emerald-50 text-emerald-700" },
  { label: "Jadwal", path: "/jadwal-kegiatan", Icon: CalendarDays, cls: "bg-rose-50 text-rose-600" },
  { label: "Alumni", path: "/alumni", Icon: GraduationCap, cls: "bg-blue-50 text-blue-600" },
  { label: "Profil", path: "/profil-lembaga", Icon: Landmark, cls: "bg-indigo-50 text-indigo-600" },
  { label: "Sosmed", path: "/tautan-sosmed", Icon: ExternalLink, cls: "bg-slate-100 text-slate-700" },
  { label: "Users", path: "/users", Icon: Users, cls: "bg-emerald-50 text-emerald-700" },
  { label: "Peran", path: "/roles", Icon: ShieldCheck, cls: "bg-purple-50 text-purple-600" },
] as const;

export function LoggedInProfileSection({
  session,
  onLogout,
}: {
  session: PwaSession;
  onLogout: () => void;
}) {
  const isStaff = session.role === "ADMIN" || session.role === "PENGASUH";

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative shrink-0">
              <img
                src="/assets/img/logo-asnawiyyah.jpg"
                alt={session.name}
                className="h-12 w-12 rounded-full border-2 border-white/40 object-cover"
              />
              <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Camera className="h-2.5 w-2.5" />
              </span>
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-extrabold">{session.name}</p>
                <span className="rounded-full bg-emerald-400/25 px-2 py-0.5 text-[8px] font-extrabold uppercase text-emerald-100">
                  {session.role}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-emerald-100">
                {session.email}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-amber-200">
                ●{" "}
                {isStaff
                  ? "Akses Operasional & CMS Aktif"
                  : "Dashboard Wali Santri Aktif"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-white/20"
          >
            <LogOut className="h-3 w-3" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {isStaff ? (
        <>
          <section className="space-y-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
                <span>Pusat Kontrol Admin</span>
              </h2>
              <span className="rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-extrabold text-[#0f7a46]">
                22 Modul Aktif
              </span>
            </div>

            <div className="grid grid-cols-7 gap-x-1 gap-y-2.5">
              {ADMIN_MODULES.map(({ label, path, Icon, cls }) => (
                <a
                  key={label}
                  href={`https://admin.asnawiyyah.or.id${path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1 text-center"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${cls}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="w-full truncate text-[8px] font-bold text-slate-600">
                    {label}
                  </span>
                </a>
              ))}
            </div>
          </section>

          <section className="space-y-2 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
            <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
              <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
              <span>Keamanan &amp; Sesi</span>
            </h2>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Mekanisme Sesi</span>
                <span className="font-bold text-slate-800">
                  Server HMAC-SHA256 Token
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Level Hak Akses</span>
                <span className="font-bold text-[#0f7a46]">
                  Full Operational {session.role === "PENGASUH" ? "Pengasuh" : "Admin"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Audit Status</span>
                <span className="font-bold text-emerald-600">
                  ● Terotentikasi
                </span>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
          <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
            <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
            <span>Menu Cepat Wali Santri</span>
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <Link
              href="/jadwal-kegiatan"
              className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-slate-800"
            >
              Jadwal Kegiatan
            </Link>
            <Link
              href="/kalender"
              className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-slate-800"
            >
              Kalender Pesantren
            </Link>
            <Link
              href="/berita"
              className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-slate-800"
            >
              Berita Pesantren
            </Link>
            <Link
              href="/ibadah"
              className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-slate-800"
            >
              Portal Ibadah
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
