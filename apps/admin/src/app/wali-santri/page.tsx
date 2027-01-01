"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  Link2,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface WaliUser {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
}

interface StudentLite {
  student_id: string;
  nis: string;
  name: string;
  program: string;
  status: string;
}

interface WaliMapRow {
  wali_id: string;
  student_id: string;
  relationship: string;
}

interface EnrichedWali extends WaliUser {
  children: {
    student_id: string;
    name: string;
    nis: string;
    relationship: string;
  }[];
}

type WaliFilter = "ALL" | "MULTI" | "SINGLE" | "UNLINKED";

export default function DataWaliSantriPage() {
  const { showToast } = useUiFeedback();
  const [waliList, setWaliList] = useState<WaliUser[]>([]);
  const [students, setStudents] = useState<StudentLite[]>([]);
  const [maps, setMaps] = useState<WaliMapRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<WaliFilter>("ALL");

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [selectedWaliId, setSelectedWaliId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [relationship, setRelationship] = useState("Wali");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [usersRes, studentsRes, mapsRes] = await Promise.all([
        supabase
          .from("users")
          .select("user_id, name, email, phone, role, status")
          .eq("role", "WALI_SANTRI")
          .order("name", { ascending: true }),
        supabase
          .from("students")
          .select("student_id, nis, name, program, status")
          .order("name", { ascending: true }),
        supabase.from("wali_santri_map").select("*"),
      ]);

      if (!usersRes.error && Array.isArray(usersRes.data)) {
        setWaliList(
          usersRes.data.map((u) => ({
            user_id: String(u.user_id || ""),
            name: String(u.name || "Wali Santri"),
            email: String(u.email || ""),
            phone: String(u.phone || ""),
            status: String(u.status || "ACTIVE").toUpperCase(),
          }))
        );
      }

      if (!studentsRes.error && Array.isArray(studentsRes.data)) {
        setStudents(
          studentsRes.data.map((s) => ({
            student_id: String(s.student_id || ""),
            nis: String(s.nis || ""),
            name: String(s.name || ""),
            program: String(s.program || ""),
            status: String(s.status || "ACTIVE").toUpperCase(),
          }))
        );
      }

      if (!mapsRes.error && Array.isArray(mapsRes.data)) {
        setMaps(
          mapsRes.data.map((m) => ({
            wali_id: String(m.wali_id || ""),
            student_id: String(m.student_id || ""),
            relationship: String(m.relationship || "Wali"),
          }))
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

  const studentById = useMemo(() => {
    const map = new Map<string, StudentLite>();
    for (const s of students) map.set(s.student_id, s);
    return map;
  }, [students]);

  const enrichedWali = useMemo<EnrichedWali[]>(() => {
    return waliList.map((w) => {
      const links = maps.filter((m) => m.wali_id === w.user_id);
      const children = links
        .map((l) => {
          const st = studentById.get(l.student_id);
          return {
            student_id: l.student_id,
            name: st?.name || l.student_id,
            nis: st?.nis || "",
            relationship: l.relationship || "Wali",
          };
        })
        .filter((c) => Boolean(c.student_id));
      return { ...w, children };
    });
  }, [waliList, maps, studentById]);

  const unlinkedStudents = useMemo(() => {
    const linkedIds = new Set(maps.map((m) => m.student_id));
    return students.filter((s) => {
      const isActive = s.status === "ACTIVE" || s.status === "AKTIF";
      return isActive && !linkedIds.has(s.student_id);
    });
  }, [students, maps]);

  const summary = useMemo(() => {
    const totalWali = enrichedWali.length;
    const linkedStudentCount = enrichedWali.reduce(
      (acc, w) => acc + w.children.length,
      0
    );
    const multiCount = enrichedWali.filter((w) => w.children.length >= 2).length;
    const singleCount = enrichedWali.filter((w) => w.children.length === 1).length;
    const activeCount = enrichedWali.filter((w) => w.status === "ACTIVE").length;
    return {
      totalWali,
      linkedStudentCount,
      multiCount,
      singleCount,
      activeCount,
      unlinkedCount: unlinkedStudents.length,
    };
  }, [enrichedWali, unlinkedStudents.length]);

  const filteredWali = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedWali.filter((w) => {
      if (filter === "MULTI" && w.children.length < 2) return false;
      if (filter === "SINGLE" && w.children.length !== 1) return false;
      if (q) {
        const matchWali =
          w.name.toLowerCase().includes(q) ||
          w.email.toLowerCase().includes(q) ||
          w.phone.toLowerCase().includes(q);
        const matchChild = w.children.some(
          (c) =>
            c.name.toLowerCase().includes(q) || c.nis.toLowerCase().includes(q)
        );
        if (!matchWali && !matchChild) return false;
      }
      return true;
    });
  }, [enrichedWali, filter, search]);

  const filteredUnlinked = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return unlinkedStudents;
    return unlinkedStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q)
    );
  }, [unlinkedStudents, search]);

  function openLinkModal(presetWaliId = "", presetStudentId = "") {
    setSelectedWaliId(presetWaliId || waliList[0]?.user_id || "");
    setSelectedStudentId(
      presetStudentId || unlinkedStudents[0]?.student_id || students[0]?.student_id || ""
    );
    setRelationship("Wali");
    setLinkModalOpen(true);
  }

  async function handleLinkSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !selectedWaliId || !selectedStudentId) return;

    setSaving(true);
    try {
      const { error } = await supabase.from("wali_santri_map").insert({
        wali_id: selectedWaliId,
        student_id: selectedStudentId,
        relationship,
      });
      if (error) throw error;

      setFeedback("Relasi Wali & Santri berhasil dihubungkan.");
      setLinkModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menghubungkan santri ke wali.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function formatWaLink(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    if (!digits) return "#";
    const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("62") ? digits : `62${digits}`;
    return `https://wa.me/${intl}`;
  }

  return (
    <AdminShell title="Data Wali Santri">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header Bar */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                KESANTRIAN &amp; KESISWAAN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Data Wali Santri &amp; Keluarga
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openLinkModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Hubungkan Santri</span>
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

        {feedback && (
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 5 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                WALI TERDAFTAR
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Users className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.totalWali}
              </span>
              <span className="text-xs font-bold text-white/90">Wali</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="truncate text-[10px] text-white/85">
                Akun orang tua terdaftar
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Terverifikasi
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                SANTRI TERHUBUNG
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.linkedStudentCount}
              </span>
              <span className="text-xs font-bold text-white/90">Anak</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="truncate text-[10px] text-white/85">
                Terkoneksi ke akun wali
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-teal-700">
                Relasi Aktif
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                WALI MULTI-SANTRI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <UsersRound className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.multiCount}
              </span>
              <span className="text-xs font-bold text-white/90">Keluarga</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="truncate text-[10px] text-white/85">
                Memiliki &ge; 2 santri
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                Kakak-Adik
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                STATUS AKUN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.activeCount}
              </span>
              <span className="text-xs font-bold text-white/90">Aktif</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="truncate text-[10px] text-white/85">
                Dapat login &amp; memantau
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                100% Siap
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                BELUM TERHUBUNG
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <UserPlus className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.unlinkedCount}
              </span>
              <span className="text-xs font-bold text-white/90">Santri</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="truncate text-[10px] text-white/85">
                Perlu aktivasi wali
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-600">
                Follow-Up
              </span>
            </div>
          </div>
        </section>

        {/* Search & Filter Pills */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama wali, WA, email, nama santri..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className={`rounded-xl px-3.5 py-2 font-bold transition ${
                filter === "ALL"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Semua ({summary.totalWali})
            </button>
            <button
              type="button"
              onClick={() => setFilter("MULTI")}
              className={`rounded-xl px-3.5 py-2 font-bold transition ${
                filter === "MULTI"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Multi-Santri (&ge;2 Anak) ({summary.multiCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("SINGLE")}
              className={`rounded-xl px-3.5 py-2 font-bold transition ${
                filter === "SINGLE"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              1 Santri ({summary.singleCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("UNLINKED")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold transition ${
                filter === "UNLINKED"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Belum Terhubung ({summary.unlinkedCount})</span>
            </button>
          </div>
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {filter === "UNLINKED" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                    <th className="px-5 py-3">No</th>
                    <th className="px-3 py-3">Nama Santri</th>
                    <th className="px-3 py-3">NIS</th>
                    <th className="px-3 py-3">Program</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUnlinked.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-xs text-slate-400"
                      >
                        Semua santri sudah terhubung dengan akun wali.
                      </td>
                    </tr>
                  ) : (
                    filteredUnlinked.map((s, idx) => (
                      <tr key={s.student_id}>
                        <td className="px-5 py-3 text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-3 font-bold text-slate-900 dark:text-white">
                          {s.name}
                        </td>
                        <td className="px-3 py-3 font-semibold text-sky-600">
                          {s.nis || "-"}
                        </td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                          {s.program || "-"}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openLinkModal("", s.student_id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Hubungkan Wali</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                    <th className="px-5 py-3">Wali Santri</th>
                    <th className="px-3 py-3">WhatsApp / HP</th>
                    <th className="px-3 py-3">Santri Terhubung (Anak Asuhan)</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-xs text-slate-400"
                      >
                        Memuat data wali santri dari Supabase...
                      </td>
                    </tr>
                  ) : filteredWali.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-xs text-slate-400"
                      >
                        Tidak ada data wali santri yang sesuai.
                      </td>
                    </tr>
                  ) : (
                    filteredWali.map((w) => (
                      <tr
                        key={w.user_id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white">
                              {w.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-bold text-slate-900 dark:text-white">
                                {w.name}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {w.email || "-"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          {w.phone ? (
                            <div className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                              <span>{w.phone}</span>
                              <a
                                href={formatWaLink(w.phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg bg-emerald-50 p-1 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400"
                                title="Chat via WhatsApp"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          {w.children.length === 0 ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-600 italic dark:text-amber-400">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Belum ada santri terhubung
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {w.children.map((c) => (
                                <span
                                  key={c.student_id}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                                >
                                  <span>{c.name}</span>
                                  {c.nis && (
                                    <span className="font-normal text-emerald-600 dark:text-emerald-400">
                                      ({c.nis})
                                    </span>
                                  )}
                                  <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700 dark:bg-slate-800 dark:text-emerald-300">
                                    {c.relationship}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {w.status === "ACTIVE" ? "Aktif" : w.status}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openLinkModal(w.user_id)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Tambah Anak</span>
                            </button>
                            {w.phone && (
                              <a
                                href={formatWaLink(w.phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400"
                                title="Hubungi WhatsApp"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Modal Hubungkan Santri ke Wali */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Hubungkan Santri ke Wali
              </h3>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleLinkSubmit} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Pilih Akun Wali Santri
                </label>
                <select
                  required
                  value={selectedWaliId}
                  onChange={(e) => setSelectedWaliId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  {waliList.map((w) => (
                    <option key={w.user_id} value={w.user_id}>
                      {w.name} ({w.email || w.user_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Pilih Santri
                </label>
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  {students.map((s) => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.name} ({s.nis || s.student_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Hubungan Keluarga
                </label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Wali">Wali</option>
                  <option value="Ayah">Ayah</option>
                  <option value="Ibu">Ibu</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? "Menghubungkan..." : "Hubungkan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
