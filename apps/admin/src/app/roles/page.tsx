"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Crown,
  List,
  Lock,
  RefreshCw,
  Save,
  Shield,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

type AccessLevel = "FULL" | "VIEW" | "INPUT" | "SELF" | "NONE";

const LEVEL_OPTIONS: { value: AccessLevel; label: string; style: string }[] = [
  {
    value: "FULL",
    label: "Penuh (CRUD)",
    style:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  {
    value: "VIEW",
    label: "Lihat Saja",
    style:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  },
  {
    value: "INPUT",
    label: "Entri & Input",
    style:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  {
    value: "SELF",
    label: "Milik Sendiri",
    style:
      "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
  },
  {
    value: "NONE",
    label: "Tutup",
    style:
      "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
  },
];

const ROLES = [
  { key: "ADMIN", label: "Admin" },
  { key: "PENGASUH", label: "Pengasuh" },
  { key: "ASATIDZ", label: "Asatidz" },
  { key: "PENGURUS", label: "Pengurus" },
  { key: "BENDAHARA", label: "Bendahara" },
  { key: "EDITOR", label: "Editor" },
] as const;

const MODULES = [
  {
    key: "santri.manage",
    name: "Master Data Santri",
    group: "KESANTRIAN",
    desc: "Biodata santri, NIS, kelas, wali, dan status aktif.",
  },
  {
    key: "wali.manage",
    name: "Data Wali Santri",
    group: "KESANTRIAN",
    desc: "Daftar akun wali santri, kontak WhatsApp, dan relasi anak.",
  },
  {
    key: "perpulangan.manage",
    name: "Perizinan & Pulang",
    group: "KESANTRIAN",
    desc: "Pengajuan izin keluar/pulang santri & verifikasi gerbang.",
  },
  {
    key: "kedisiplinan.manage",
    name: "Kedisiplinan & Ta'zir",
    group: "KESANTRIAN",
    desc: "Catatan pelanggaran, poin, dan pembinaan santri.",
  },
  {
    key: "tahfidz.manage",
    name: "Tahfidz Al-Qur'an",
    group: "AKADEMIK",
    desc: "Hafalan 30 juz, rekapitulasi, target & plotting halaqah.",
  },
  {
    key: "tahfidz.evaluasi",
    name: "Evaluasi & Riwayat Tahfidz",
    group: "AKADEMIK",
    desc: "Analitik setoran hafalan, filter periode & cetak rapor.",
  },
  {
    key: "pegawai.manage",
    name: "Data Pegawai & Keaktifan",
    group: "KEPEGAWAIAN",
    desc: "Direktori asatidz, keaktifan mengajar, dan izin badal.",
  },
  {
    key: "ppdb.manage",
    name: "PPDB & Alumni",
    group: "LAYANAN",
    desc: "Verifikasi pendaftar santri baru & basis data alumni.",
  },
  {
    key: "cms.manage",
    name: "Portal & Publikasi CMS",
    group: "PUBLIKASI",
    desc: "Berita, banner slider, galeri foto, profil & sosmed.",
  },
  {
    key: "users.manage",
    name: "Manajemen Pengguna & Peran",
    group: "SISTEM",
    desc: "Kelola akun admin, operator, dan konfigurasi RBAC.",
  },
] as const;

const DEFAULT_LEVELS: Record<string, Record<string, AccessLevel>> = {
  ADMIN: {
    "santri.manage": "FULL",
    "wali.manage": "FULL",
    "perpulangan.manage": "FULL",
    "kedisiplinan.manage": "FULL",
    "tahfidz.manage": "FULL",
    "tahfidz.evaluasi": "FULL",
    "pegawai.manage": "FULL",
    "ppdb.manage": "FULL",
    "cms.manage": "FULL",
    "users.manage": "VIEW",
  },
  PENGASUH: {
    "santri.manage": "VIEW",
    "wali.manage": "VIEW",
    "perpulangan.manage": "FULL",
    "kedisiplinan.manage": "FULL",
    "tahfidz.manage": "VIEW",
    "tahfidz.evaluasi": "VIEW",
    "pegawai.manage": "VIEW",
    "ppdb.manage": "VIEW",
    "cms.manage": "NONE",
    "users.manage": "NONE",
  },
  ASATIDZ: {
    "santri.manage": "VIEW",
    "wali.manage": "VIEW",
    "perpulangan.manage": "INPUT",
    "kedisiplinan.manage": "INPUT",
    "tahfidz.manage": "FULL",
    "tahfidz.evaluasi": "FULL",
    "pegawai.manage": "SELF",
    "ppdb.manage": "NONE",
    "cms.manage": "NONE",
    "users.manage": "NONE",
  },
  PENGURUS: {
    "santri.manage": "VIEW",
    "wali.manage": "VIEW",
    "perpulangan.manage": "INPUT",
    "kedisiplinan.manage": "FULL",
    "tahfidz.manage": "VIEW",
    "tahfidz.evaluasi": "VIEW",
    "pegawai.manage": "NONE",
    "ppdb.manage": "NONE",
    "cms.manage": "NONE",
    "users.manage": "NONE",
  },
  BENDAHARA: {
    "santri.manage": "VIEW",
    "wali.manage": "VIEW",
    "perpulangan.manage": "NONE",
    "kedisiplinan.manage": "NONE",
    "tahfidz.manage": "NONE",
    "tahfidz.evaluasi": "NONE",
    "pegawai.manage": "VIEW",
    "ppdb.manage": "FULL",
    "cms.manage": "NONE",
    "users.manage": "NONE",
  },
  EDITOR: {
    "santri.manage": "NONE",
    "wali.manage": "NONE",
    "perpulangan.manage": "NONE",
    "kedisiplinan.manage": "NONE",
    "tahfidz.manage": "NONE",
    "tahfidz.evaluasi": "NONE",
    "pegawai.manage": "NONE",
    "ppdb.manage": "VIEW",
    "cms.manage": "FULL",
    "users.manage": "NONE",
  },
};

interface RoleCatalogItem {
  key: string;
  title: string;
  badge: string;
  category: "eksekutif" | "fungsional" | "pengasuh" | "wali";
  desc: string;
  badgeClass: string;
  iconBg: string;
}

const ROLE_CATALOG: RoleCatalogItem[] = [
  {
    key: "SUPER_ADMIN",
    title: "Super Administrator",
    badge: "AKSES PENUH",
    category: "eksekutif",
    desc: "Otoritas tertinggi sistem dengan kendali mutlak atas seluruh modul, basis data, konfigurasi teknis, dan penetapan peran pengguna.",
    badgeClass: "bg-purple-50 text-purple-700",
    iconBg: "bg-purple-100 text-purple-600",
  },
  {
    key: "ADMIN",
    title: "Administrator Lembaga",
    badge: "OPERASIONAL",
    category: "eksekutif",
    desc: "Pengelola operasional harian pondok yang mengatur data santri, akademik, kepengurusan, publikasi konten, dan akun pengguna standar.",
    badgeClass: "bg-emerald-50 text-emerald-700",
    iconBg: "bg-emerald-100 text-emerald-700",
  },
  {
    key: "PENGASUH",
    title: "Dewan Masyayikh / Pengasuh",
    badge: "EKSEKUTIF",
    category: "pengasuh",
    desc: "Akses khusus Dewan Masyayikh untuk supervisi menyeluruh perkembangan santri, tahfidz, kedisiplinan, dan kegiatan pondok tanpa beban input operasional.",
    badgeClass: "bg-sky-50 text-sky-700",
    iconBg: "bg-amber-100 text-amber-700",
  },
  {
    key: "ASATIDZ",
    title: "Dewan Asatidz / Pengajar",
    badge: "AKADEMIK",
    category: "fungsional",
    desc: "Guru pengampu pembelajaran dan pengasuh halaqah tahfidz untuk pencatatan setoran, presensi halaqah, dan evaluasi hafalan santri.",
    badgeClass: "bg-indigo-50 text-indigo-700",
    iconBg: "bg-indigo-100 text-indigo-600",
  },
  {
    key: "PENGURUS",
    title: "Pengurus / Kesantrian",
    badge: "KESANTRIAN",
    category: "fungsional",
    desc: "Staf operasional dan pengurus harian pondok yang mengawal ketertiban santri, absensi kegiatan, perizinan, dan catatan kedisiplinan.",
    badgeClass: "bg-teal-50 text-teal-700",
    iconBg: "bg-teal-100 text-teal-700",
  },
  {
    key: "BENDAHARA",
    title: "Bendahara / Keuangan",
    badge: "FINANSIAL",
    category: "fungsional",
    desc: "Petugas administrasi keuangan yang mencatat pembayaran SPP, syahriah, administrasi PPDB, dan laporan kas pesantren.",
    badgeClass: "bg-amber-50 text-amber-700",
    iconBg: "bg-emerald-100 text-emerald-700",
  },
  {
    key: "WALI_SANTRI",
    title: "Wali Santri",
    badge: "PORTAL WALI",
    category: "wali",
    desc: "Orang tua atau wali santri yang memantau perkembangan tahfidz, kedisiplinan, dan perizinan putra-putrinya melalui portal wali.",
    badgeClass: "bg-sky-50 text-sky-700",
    iconBg: "bg-sky-100 text-sky-600",
  },
];

interface SimpleUser {
  user_id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

export default function RolesPermissionsPage() {
  const { user } = useAuth();
  const { showToast } = useUiFeedback();
  const [levels, setLevels] =
    useState<Record<string, Record<string, AccessLevel>>>(DEFAULT_LEVELS);
  const [allUsers, setAllUsers] = useState<SimpleUser[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState<
    "ALL" | "eksekutif" | "fungsional" | "pengasuh" | "wali"
  >("ALL");
  const [viewAccountsRole, setViewAccountsRole] =
    useState<RoleCatalogItem | null>(null);
  const [viewPermsRole, setViewPermsRole] = useState<RoleCatalogItem | null>(
    null
  );

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [permRes, usersRes] = await Promise.all([
        supabase.from("roles_permissions").select("*"),
        supabase
          .from("users")
          .select("user_id, name, email, role, status")
          .order("name", { ascending: true }),
      ]);

      if (!usersRes.error && Array.isArray(usersRes.data)) {
        const mapped = usersRes.data.map((u, idx) => ({
          user_id: String(u.user_id || `USR-${idx}`),
          name: String(u.name || "Pengguna"),
          email: String(u.email || ""),
          role: String(u.role || "WALI_SANTRI").toUpperCase(),
          status: String(u.status || "ACTIVE").toUpperCase(),
        }));
        setAllUsers(mapped);
        setUserCount(mapped.length);
      }

      if (!permRes.error && Array.isArray(permRes.data) && permRes.data.length > 0) {
        const next: Record<string, Record<string, AccessLevel>> = JSON.parse(
          JSON.stringify(DEFAULT_LEVELS)
        );
        for (const row of permRes.data) {
          const rKey = String(row.role_key || "").toUpperCase();
          if (!next[rKey]) continue;
          const activeList = Array.isArray(row.active_permissions_json)
            ? row.active_permissions_json.map(String)
            : [];
          for (const mod of MODULES) {
            if (activeList.includes(mod.key)) {
              if (next[rKey][mod.key] === "NONE") {
                next[rKey][mod.key] = "VIEW";
              }
            } else if (activeList.length > 0) {
              next[rKey][mod.key] = "NONE";
            }
          }
        }
        setLevels(next);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadData(false);
    });
    return () => cancelAnimationFrame(id);
  }, [loadData]);

  function setCell(roleKey: string, modKey: string, level: AccessLevel) {
    setLevels((prev) => ({
      ...prev,
      [roleKey]: {
        ...(prev[roleKey] || {}),
        [modKey]: level,
      },
    }));
  }

  function applyQuickAction(roleKey: string, level: AccessLevel) {
    const nextRoleMap: Record<string, AccessLevel> = {};
    for (const mod of MODULES) nextRoleMap[mod.key] = level;
    setLevels((prev) => ({ ...prev, [roleKey]: nextRoleMap }));
    showToast(
      `Semua modul untuk ${roleKey} diubah ke "${
        LEVEL_OPTIONS.find((o) => o.value === level)?.label
      }". Klik Simpan untuk menerapkan.`,
      "info"
    );
  }

  async function handleSave() {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setSaving(true);
    try {
      const rows: { role_key: string; active_permissions_json: string[] }[] =
        ROLES.map((r) => {
          const activePerms: string[] = MODULES.filter(
            (m) => (levels[r.key]?.[m.key] || "NONE") !== "NONE"
          ).map((m) => m.key);
          if (!activePerms.includes("dashboard.view")) {
            activePerms.unshift("dashboard.view");
          }
          return {
            role_key: r.key,
            active_permissions_json: activePerms,
          };
        });
      rows.unshift({
        role_key: "SUPER_ADMIN",
        active_permissions_json: [
          "dashboard.view",
          ...MODULES.map((m) => m.key),
        ],
      });

      const { error } = await supabase
        .from("roles_permissions")
        .upsert(rows, { onConflict: "role_key" });
      if (error) throw error;
      showToast("Matriks Role & Hak Akses berhasil disimpan.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan hak akses.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredCatalog = useMemo(
    () =>
      catalogFilter === "ALL"
        ? ROLE_CATALOG
        : ROLE_CATALOG.filter((r) => r.category === catalogFilter),
    [catalogFilter]
  );

  function countUsersByRole(roleKey: string): number {
    return allUsers.filter((u) => u.role === roleKey).length;
  }

  function countActivePerms(roleKey: string): number {
    if (roleKey === "SUPER_ADMIN") return MODULES.length;
    if (roleKey === "WALI_SANTRI") return 1;
    const map = levels[roleKey] || {};
    return MODULES.filter((m) => (map[m.key] || "NONE") !== "NONE").length;
  }

  function renderRoleIcon(key: string) {
    switch (key) {
      case "SUPER_ADMIN":
        return <Crown className="h-5 w-5" />;
      case "ADMIN":
        return <Shield className="h-5 w-5" />;
      case "PENGASUH":
        return <Users className="h-5 w-5" />;
      case "BENDAHARA":
        return <Wallet className="h-5 w-5" />;
      case "PENGURUS":
        return <Briefcase className="h-5 w-5" />;
      default:
        return <Users className="h-5 w-5" />;
    }
  }

  return (
    <AdminShell title="Manajemen Peran">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header Bar */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                  KEAMANAN &amp; OTORITAS
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                  <Lock className="h-2.5 w-2.5" />
                  RBAC Active
                </span>
              </div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Manajemen Peran &amp; Hak Akses
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700 hover:bg-purple-100 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Panduan RBAC</span>
            </button>
            <Link
              href="/users"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Kelola Akun</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Menyimpan..." : "Simpan"}</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </section>

        {/* 4 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL PERAN SISTEM
              </span>
              <Shield className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">{ROLES.length + 1}</span>
              <span className="text-xs font-bold text-white/90">Role ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Hierarki wewenang RBAC
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Hierarki RBAC
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL AKUN TERDATA
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : userCount}
              </span>
              <span className="text-xs font-bold text-white/90">Pengguna</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                User terpetakan pada peran
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Pengguna Aktif
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                MODUL TERPROTEKSI
              </span>
              <Lock className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">{MODULES.length}</span>
              <span className="text-xs font-bold text-white/90">Modul</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Matriks izin &amp; fitur
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Matriks Izin
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                PERAN ANDA SAAT INI
              </span>
              <Crown className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-3">
              <span className="text-2xl font-extrabold">
                {user?.role || "Admin"}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Otoritas akun yang login
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                Sesi Aktif
              </span>
            </div>
          </div>
        </section>

        {/* RBAC Matrix Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Matriks Hak Akses per Modul Sistem (RBAC Table)
                </h2>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {MODULES.length} Modul Terproteksi
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Konfigurasi dinamis 5 tingkat otoritas: ubah langsung lewat
                dropdown di tiap sel.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-500">
              <span className="text-emerald-600">● Penuh (CRUD)</span>
              <span className="text-sky-600">● Lihat Saja</span>
              <span className="text-amber-600">● Entri &amp; Input</span>
              <span className="text-teal-600">● Milik Sendiri</span>
              <span className="text-slate-400">● Tutup</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200">
                  <th className="min-w-[260px] px-5 py-3">
                    Modul &amp; Fitur Aplikasi
                  </th>
                  <th className="px-3 py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="inline-flex items-center gap-1 text-purple-700 dark:text-purple-300">
                        <Crown className="h-3 w-3" /> Super Admin
                      </span>
                      <span className="rounded bg-purple-50 px-2 py-0.5 text-[9px] font-bold text-purple-600">
                        Terkunci
                      </span>
                    </div>
                  </th>
                  {ROLES.map((r) => (
                    <th key={r.key} className="px-2.5 py-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span>{r.label}</span>
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const val = e.target.value as AccessLevel | "";
                            if (val) applyQuickAction(r.key, val);
                            e.target.value = "";
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500 outline-none dark:border-slate-700 dark:bg-slate-800"
                        >
                          <option value="">Aksi Cepat</option>
                          <option value="FULL">Semua Penuh</option>
                          <option value="VIEW">Semua Lihat</option>
                          <option value="NONE">Semua Tutup</option>
                        </select>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {MODULES.map((mod) => (
                  <tr
                    key={mod.key}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {mod.name}
                        </p>
                        <span className="text-[9px] font-extrabold text-slate-400">
                          {mod.group}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{mod.desc}</p>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Crown className="h-3 w-3" /> Penuh
                      </span>
                    </td>
                    {ROLES.map((r) => {
                      const val = levels[r.key]?.[mod.key] || "NONE";
                      const opt =
                        LEVEL_OPTIONS.find((o) => o.value === val) ||
                        LEVEL_OPTIONS[4];
                      return (
                        <td key={r.key} className="px-2 py-3.5 text-center">
                          <select
                            value={val}
                            onChange={(e) =>
                              setCell(
                                r.key,
                                mod.key,
                                e.target.value as AccessLevel
                              )
                            }
                            className={`w-full max-w-[130px] rounded-xl border px-2 py-1 text-[10px] font-bold outline-none ${opt.style}`}
                          >
                            {LEVEL_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Katalog Peran & Direktori Pengguna */}
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Katalog Peran &amp; Direktori Pengguna
              </h2>
              <p className="text-[11px] text-slate-400">
                Informasi profil tugas dan daftar akun per peran. Hak akses
                operasional diatur terpusat pada Tabel Matriks di atas.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-emerald-600">
              Klik &ldquo;Lihat Akun&rdquo; untuk melihat pengguna aktif
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-3 dark:border-slate-800">
            {(
              [
                { id: "ALL", label: "Semua Peran" },
                { id: "eksekutif", label: "Eksekutif (Admin)" },
                {
                  id: "fungsional",
                  label: "Fungsional (Asatidz / Bendahara / Pengurus)",
                },
                { id: "pengasuh", label: "Pengasuh" },
                { id: "wali", label: "Wali Santri" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCatalogFilter(pill.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  catalogFilter === pill.id
                    ? "bg-emerald-700 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredCatalog.map((item) => {
              const count = countUsersByRole(item.key);
              const permCount = countActivePerms(item.key);
              return (
                <article
                  key={item.key}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-emerald-200 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${item.iconBg}`}
                        >
                          {renderRoleIcon(item.key)}
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold leading-tight text-slate-900 dark:text-white">
                            {item.title}
                          </h3>
                          <span className="mt-0.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            {item.key}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${item.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </p>

                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      {item.key === "SUPER_ADMIN"
                        ? "Semua Hak Akses"
                        : `${permCount} Modul Aktif`}
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setViewAccountsRole(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Lihat Akun</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewPermsRole(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <List className="h-3.5 w-3.5" />
                        <span>Rincian Izin</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {count} Akun Terdaftar
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewPermsRole(item)}
                        className="font-bold text-slate-400 hover:text-emerald-600"
                      >
                        Profil Wewenang →
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Modal Lihat Akun per Peran */}
      {viewAccountsRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Akun {viewAccountsRole.title}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {countUsersByRole(viewAccountsRole.key)} akun terdaftar dengan
                  peran {viewAccountsRole.key}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewAccountsRole(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto text-xs">
              {allUsers.filter((u) => u.role === viewAccountsRole.key).length ===
              0 ? (
                <p className="py-10 text-center text-slate-400">
                  Belum ada akun terdaftar pada peran ini.
                </p>
              ) : (
                allUsers
                  .filter((u) => u.role === viewAccountsRole.key)
                  .map((u) => (
                    <div
                      key={u.user_id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900 dark:text-white">
                          {u.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {u.email || "-"}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          u.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {u.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                  ))
              )}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Link
                href="/users"
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Kelola di Manajemen Pengguna
              </Link>
              <button
                type="button"
                onClick={() => setViewAccountsRole(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Rincian Izin per Peran */}
      {viewPermsRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Rincian Izin: {viewPermsRole.title}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {viewPermsRole.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewPermsRole(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto text-xs">
              {MODULES.map((m) => {
                const lvl: AccessLevel =
                  viewPermsRole.key === "SUPER_ADMIN"
                    ? "FULL"
                    : viewPermsRole.key === "WALI_SANTRI"
                    ? "NONE"
                    : levels[viewPermsRole.key]?.[m.key] || "NONE";
                const opt =
                  LEVEL_OPTIONS.find((o) => o.value === lvl) ||
                  LEVEL_OPTIONS[4];
                return (
                  <div
                    key={m.key}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-2.5 dark:border-slate-800"
                  >
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">
                        {m.name}
                      </p>
                      <p className="text-[10px] text-slate-400">{m.group}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${opt.style}`}
                    >
                      {opt.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setViewPermsRole(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Panduan RBAC */}
      {guideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Panduan 5 Tingkat Hak Akses RBAC
              </h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              {LEVEL_OPTIONS.map((o) => (
                <div
                  key={o.value}
                  className="flex items-start gap-3 rounded-2xl border border-slate-100 p-3 dark:border-slate-800"
                >
                  <span
                    className={`shrink-0 rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${o.style}`}
                  >
                    {o.label}
                  </span>
                  <p className="text-slate-600 dark:text-slate-300">
                    {o.value === "FULL" &&
                      "Akses penuh untuk melihat, menambah, mengubah, dan menghapus data."}
                    {o.value === "VIEW" &&
                      "Hanya dapat melihat dan meninjau data tanpa mengubah."}
                    {o.value === "INPUT" &&
                      "Dapat menambah catatan/entri baru tanpa menghapus data utama."}
                    {o.value === "SELF" &&
                      "Terbatas pada data yang terkait dengan akun sendiri."}
                    {o.value === "NONE" &&
                      "Modul disembunyikan dan dibatasi dari akses peran ini."}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
