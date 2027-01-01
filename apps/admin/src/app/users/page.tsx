"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Crown,
  GraduationCap,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

interface UserRecord {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  last_login_at?: string;
  last_seen_at?: string;
  linkedCount: number;
}

const ROLE_OPTIONS = [
  "SUPER_ADMIN",
  "ADMIN",
  "PENGASUH",
  "BENDAHARA",
  "PENGURUS",
  "ASATIDZ",
  "EDITOR",
  "WALI_SANTRI",
] as const;

const EMPTY_FORM = {
  user_id: "",
  name: "",
  email: "",
  phone: "",
  role: "WALI_SANTRI",
  status: "ACTIVE",
};

type RoleTabKey =
  | "ALL"
  | "ONLINE"
  | "WALI_SANTRI"
  | "ASATIDZ"
  | "PENGURUS"
  | "BENDAHARA"
  | "PENGASUH"
  | "ADMIN";

function isUserOnline(
  u: UserRecord,
  currentEmail?: string
): boolean {
  if (
    currentEmail &&
    u.email &&
    u.email.toLowerCase() === currentEmail.toLowerCase()
  ) {
    return true;
  }
  const ts = u.last_seen_at || u.last_login_at;
  if (!ts) return false;
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return false;
  return Date.now() - d.getTime() <= 15 * 60 * 1000;
}

function formatRoleLabel(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Administrator";
    case "PENGASUH":
      return "Pengasuh";
    case "BENDAHARA":
      return "Bendahara";
    case "PENGURUS":
      return "Pengurus";
    case "ASATIDZ":
      return "Asatidz";
    case "EDITOR":
      return "Editor";
    case "WALI_SANTRI":
      return "Wali Santri";
    default:
      return role;
  }
}

function roleBadgeStyle(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800";
    case "ADMIN":
    case "PENGASUH":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
    case "ASATIDZ":
    case "EDITOR":
      return "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800";
    case "BENDAHARA":
    case "PENGURUS":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";
    default:
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
  }
}

function formatWaLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "#";
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
    ? digits
    : `62${digits}`;
  return `https://wa.me/${intl}`;
}

function formatRelativeActive(iso?: string): string {
  if (!iso) return "Belum aktif";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum aktif";
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} hari lalu`;
}

export default function ManajemenPenggunaPage() {
  const { user: currentUser } = useAuth();
  const { showToast, confirmAction } = useUiFeedback();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<RoleTabKey>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [userRes, mapRes] = await Promise.all([
        supabase
          .from("users")
          .select(
            "user_id, name, email, phone, role, status, last_login_at, last_seen_at"
          )
          .order("created_at", { ascending: false }),
        supabase.from("wali_santri_map").select("wali_id"),
      ]);

      const countByWali = new Map<string, number>();
      if (!mapRes.error && Array.isArray(mapRes.data)) {
        for (const m of mapRes.data) {
          const wid = String(m.wali_id || "");
          if (wid) countByWali.set(wid, (countByWali.get(wid) || 0) + 1);
        }
      }

      if (!userRes.error && Array.isArray(userRes.data)) {
        setUsers(
          userRes.data.map((u, idx) => {
            const uid = String(u.user_id || `USR-${idx}`);
            return {
              user_id: uid,
              name: String(u.name || "Pengguna"),
              email: String(u.email || ""),
              phone: String(u.phone || ""),
              role: String(u.role || "WALI_SANTRI").toUpperCase(),
              status: String(u.status || "ACTIVE").toUpperCase(),
              last_login_at: u.last_login_at
                ? String(u.last_login_at)
                : undefined,
              last_seen_at: u.last_seen_at
                ? String(u.last_seen_at)
                : undefined,
              linkedCount: countByWali.get(uid) || 0,
            };
          })
        );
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

  const counts = useMemo(() => {
    const total = users.length;
    const online = users.filter((u) =>
      isUserOnline(u, currentUser?.email)
    ).length;
    const wali = users.filter((u) => u.role === "WALI_SANTRI").length;
    const asatidz = users.filter((u) => u.role === "ASATIDZ").length;
    const pengurus = users.filter((u) => u.role === "PENGURUS").length;
    const bendahara = users.filter((u) => u.role === "BENDAHARA").length;
    const pengasuh = users.filter((u) => u.role === "PENGASUH").length;
    const admin = users.filter(
      (u) => u.role === "ADMIN" || u.role === "SUPER_ADMIN"
    ).length;
    return { total, online, wali, asatidz, pengurus, bendahara, pengasuh, admin };
  }, [users, currentUser?.email]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (activeTab === "ONLINE") {
        if (!isUserOnline(u, currentUser?.email)) return false;
      } else if (activeTab === "ADMIN") {
        if (u.role !== "ADMIN" && u.role !== "SUPER_ADMIN") return false;
      } else if (activeTab !== "ALL" && u.role !== activeTab) {
        return false;
      }
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          u.user_id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, search, activeTab, currentUser?.email]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      user_id: `USR_${Date.now()}`,
    });
    setModalOpen(true);
  }

  function openEditModal(u: UserRecord) {
    setEditingId(u.user_id);
    setForm({
      user_id: u.user_id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload = {
        user_id: form.user_id.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        role: form.role,
        status: form.status,
      };

      if (editingId) {
        const { error } = await supabase
          .from("users")
          .update(payload)
          .eq("user_id", editingId);
        if (error) throw error;
        showToast(`Akun "${payload.name}" berhasil diperbarui.`, "success");
      } else {
        const { error } = await supabase.from("users").insert(payload);
        if (error) throw error;
        showToast(`Akun baru "${payload.name}" berhasil ditambahkan.`, "success");
      }
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan pengguna.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(u: UserRecord) {
    if (u.role === "SUPER_ADMIN") {
      showToast("Akun SUPER_ADMIN dilindungi dari perubahan status.", "warning");
      return;
    }
    const isActive = u.status === "ACTIVE" || u.status === "AKTIF";
    const nextStatus = isActive ? "SUSPENDED" : "ACTIVE";
    const ok = await confirmAction({
      title: isActive ? "Nonaktifkan Akun" : "Aktifkan Akun",
      message: isActive
        ? `Nonaktifkan akun "${u.name}" (${u.email})?`
        : `Aktifkan kembali akun "${u.name}" (${u.email})?`,
      confirmText: isActive ? "Nonaktifkan" : "Aktifkan",
      danger: isActive,
    });
    if (!ok) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("users")
      .update({ status: nextStatus })
      .eq("user_id", u.user_id);
    if (error) {
      showToast(`Gagal mengubah status: ${error.message}`, "error");
      return;
    }
    showToast(
      `Status akun "${u.name}" diubah menjadi ${
        nextStatus === "ACTIVE" ? "Aktif" : "Nonaktif"
      }.`,
      "success"
    );
    await loadData(false);
  }

  const tabs: { id: RoleTabKey; label: string; count: number; online?: boolean }[] = [
    { id: "ALL", label: "Semua", count: counts.total },
    { id: "ONLINE", label: "Online", count: counts.online, online: true },
    { id: "WALI_SANTRI", label: "Wali Santri", count: counts.wali },
    { id: "ASATIDZ", label: "Asatidz", count: counts.asatidz },
    { id: "PENGURUS", label: "Pengurus", count: counts.pengurus },
    { id: "BENDAHARA", label: "Bendahara", count: counts.bendahara },
    { id: "PENGASUH", label: "Pengasuh", count: counts.pengasuh },
    { id: "ADMIN", label: "Admin", count: counts.admin },
  ];

  return (
    <AdminShell title="Manajemen Pengguna">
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
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                DASHBOARD ADMIN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Manajemen Pengguna Terpadu
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Tambah Pengguna</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </section>

        {/* 4 Gradient KPI Cards matching screenshot */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL PENGGUNA
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : counts.total}
              </span>
              <span className="text-xs font-bold text-white/90">Akun ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Seluruh user terdaftar
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Semua Akun
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                WALI SANTRI
              </span>
              <UsersRound className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : counts.wali}
              </span>
              <span className="text-xs font-bold text-white/90">Wali</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Akses portal santri
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Portal Wali
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                PENGASUH
              </span>
              <Crown className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : counts.pengasuh}
              </span>
              <span className="text-xs font-bold text-white/90">Pimpinan</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Monitoring &amp; Restu
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                Pengasuh
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                ADMINISTRATOR
              </span>
              <ShieldCheck className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : counts.admin}
              </span>
              <span className="text-xs font-bold text-white/90">Admin</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Otoritas sistem &amp; IT
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-purple-700">
                Admin / Super
              </span>
            </div>
          </div>
        </section>

        {/* Tabs & Search */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 xl:flex-row xl:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? tab.online
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-emerald-700 text-white shadow-2xs"
                    : tab.online
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {tab.online && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      activeTab === tab.id ? "bg-white" : "bg-emerald-500"
                    }`}
                  />
                )}
                <span>
                  {tab.label} ({tab.count})
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full xl:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, HP..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </section>

        {/* Users Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Pengguna</th>
                  <th className="px-3 py-3">WhatsApp / HP</th>
                  <th className="px-3 py-3">Peran</th>
                  <th className="px-3 py-3">Santri Terhubung</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat daftar pengguna...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Tidak ada pengguna yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const isActive =
                      u.status === "ACTIVE" || u.status === "AKTIF";
                    const initial = (u.name || "U").trim()[0].toUpperCase();
                    return (
                      <tr
                        key={u.user_id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-bold text-slate-900 dark:text-white">
                                {u.name}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {u.email || "-"} &bull;{" "}
                                {isUserOnline(u, currentUser?.email) ? (
                                  <span className="font-bold text-emerald-600">
                                    Online
                                  </span>
                                ) : (
                                  formatRelativeActive(
                                    u.last_seen_at || u.last_login_at
                                  )
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          {u.phone ? (
                            <a
                              href={formatWaLink(u.phone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-emerald-600 dark:text-slate-200"
                            >
                              <span>{u.phone}</span>
                              <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${roleBadgeStyle(
                              u.role
                            )}`}
                          >
                            <Shield className="h-3 w-3" />
                            <span>{formatRoleLabel(u.role)}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          {u.role === "WALI_SANTRI" ? (
                            <Link
                              href="/wali-santri"
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300"
                            >
                              <GraduationCap className="h-3 w-3" />
                              <span>
                                {u.linkedCount > 0
                                  ? `${u.linkedCount} Santri`
                                  : "Santri"}
                              </span>
                            </Link>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              isActive
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isActive ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                            />
                            {isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(u)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            {u.role !== "SUPER_ADMIN" && (
                              <button
                                type="button"
                                onClick={() => void toggleStatus(u)}
                                title={
                                  isActive
                                    ? "Nonaktifkan Akun"
                                    : "Aktifkan Akun"
                                }
                                aria-label={
                                  isActive
                                    ? `Nonaktifkan ${u.name}`
                                    : `Aktifkan ${u.name}`
                                }
                                className={`rounded-xl p-1.5 transition ${
                                  isActive
                                    ? "bg-rose-50 text-rose-600 hover:bg-rose-100"
                                    : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                }`}
                              >
                                {isActive ? (
                                  <UserMinus className="h-3.5 w-3.5" />
                                ) : (
                                  <Plus className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Tambah / Edit Pengguna */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Pengguna" : "Tambah Pengguna Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    No. WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Peran (Role)
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {formatRoleLabel(r)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Status Akun
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="SUSPENDED">Nonaktif / Suspended</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-700 px-5 py-2 font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
