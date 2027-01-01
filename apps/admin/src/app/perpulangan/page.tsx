"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

interface IzinRecord {
  id_izin: string;
  student_id: string;
  student_nis: string;
  student_name: string;
  kategori: string;
  alasan: string;
  penjemput_nama: string;
  penjemput_hubungan: string;
  penjemput_kontak: string;
  tgl_mulai: string;
  jam_mulai: string;
  tgl_kembali: string;
  jam_kembali: string;
  status: string;
  created_at?: string;
}

interface StudentOption {
  student_id: string;
  nis: string;
  name: string;
}

type StatusFilter =
  | "ALL"
  | "PENDING"
  | "DISETUJUI"
  | "KELUAR"
  | "KEMBALI"
  | "TERLAMBAT";

export default function PerizinanPulangPage() {
  const { user } = useAuth();
  const { showToast } = useUiFeedback();
  const [records, setRecords] = useState<IzinRecord[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [kategoriFilter, setKategoriFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [formStudentId, setFormStudentId] = useState("");
  const [formKategori, setFormKategori] = useState("PULANG");
  const [formAlasan, setFormAlasan] = useState("");
  const [formPenjemput, setFormPenjemput] = useState("");
  const [formHubungan, setFormHubungan] = useState("Orang Tua");
  const [formKontak, setFormKontak] = useState("");
  const [formTglMulai, setFormTglMulai] = useState("");
  const [formTglKembali, setFormTglKembali] = useState("");

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [izinRes, studentsRes] = await Promise.all([
        supabase
          .from("izin_perpulangan")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("students")
          .select("student_id, nis, name")
          .order("name", { ascending: true }),
      ]);

      if (!izinRes.error && Array.isArray(izinRes.data)) {
        setRecords(
          izinRes.data.map((r) => ({
            id_izin: String(r.id_izin || r.id || ""),
            student_id: String(r.student_id || ""),
            student_nis: String(r.student_nis || ""),
            student_name: String(r.student_name || "Santri"),
            kategori: String(r.kategori || "PULANG").toUpperCase(),
            alasan: String(r.alasan || ""),
            penjemput_nama: String(r.penjemput_nama || ""),
            penjemput_hubungan: String(r.penjemput_hubungan || "Orang Tua"),
            penjemput_kontak: String(r.penjemput_kontak || ""),
            tgl_mulai: String(r.tgl_mulai || ""),
            jam_mulai: String(r.jam_mulai || ""),
            tgl_kembali: String(r.tgl_kembali || ""),
            jam_kembali: String(r.jam_kembali || ""),
            status: String(r.status || "PENDING_PENGURUS").toUpperCase(),
            created_at: r.created_at ? String(r.created_at) : undefined,
          }))
        );
      }

      if (!studentsRes.error && Array.isArray(studentsRes.data)) {
        const list = studentsRes.data.map((s) => ({
          student_id: String(s.student_id || ""),
          nis: String(s.nis || ""),
          name: String(s.name || ""),
        }));
        setStudents(list);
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

  const summary = useMemo(() => {
    const total = records.length;
    const pending = records.filter((r) => r.status.startsWith("PENDING")).length;
    const keluar = records.filter((r) => r.status === "KELUAR").length;
    const kembali = records.filter((r) => r.status === "KEMBALI").length;
    const terlambatOrDitolak = records.filter(
      (r) => r.status === "TERLAMBAT" || r.status === "DITOLAK"
    ).length;
    return { total, pending, keluar, kembali, terlambatOrDitolak };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === "PENDING" && !r.status.startsWith("PENDING")) {
        return false;
      }
      if (
        statusFilter !== "ALL" &&
        statusFilter !== "PENDING" &&
        r.status !== statusFilter
      ) {
        return false;
      }
      if (kategoriFilter !== "ALL" && r.kategori !== kategoriFilter) {
        return false;
      }
      if (q) {
        const hit =
          r.student_name.toLowerCase().includes(q) ||
          r.student_nis.toLowerCase().includes(q) ||
          r.alasan.toLowerCase().includes(q) ||
          r.penjemput_nama.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [records, statusFilter, kategoriFilter, search]);

  async function updateStatus(idIzin: string, nextStatus: string, label: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const patch: Record<string, unknown> = { status: nextStatus };
    const nowIso = new Date().toISOString();
    if (nextStatus === "DISETUJUI") {
      patch.pengurus_approved_by = user?.name || user?.email || "Admin";
      patch.pengurus_approved_at = nowIso;
    }

    const { error } = await supabase
      .from("izin_perpulangan")
      .update(patch)
      .eq("id_izin", idIzin);

    if (error) {
      showToast(`Gagal memperbarui status: ${error.message}`, "error");
      return;
    }
    const msg = `Status izin berhasil diubah menjadi ${label}.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  function openCreateModal() {
    const today = new Date().toISOString().slice(0, 10);
    setFormStudentId(students[0]?.student_id || "");
    setFormKategori("PULANG");
    setFormAlasan("");
    setFormPenjemput("");
    setFormHubungan("Orang Tua");
    setFormKontak("");
    setFormTglMulai(today);
    setFormTglKembali(today);
    setModalOpen(true);
  }

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    const student = students.find((s) => s.student_id === formStudentId);
    if (!supabase || !student) return;

    setSaving(true);
    try {
      const idIzin = `IZN-${Date.now()}`;
      const { error } = await supabase.from("izin_perpulangan").insert({
        id_izin: idIzin,
        student_id: student.student_id,
        student_nis: student.nis,
        student_name: student.name,
        kategori: formKategori,
        alasan: formAlasan.trim(),
        penjemput_nama: formPenjemput.trim(),
        penjemput_hubungan: formHubungan,
        penjemput_kontak: formKontak.trim(),
        tgl_mulai: formTglMulai,
        jam_mulai: "08:00",
        tgl_kembali: formTglKembali,
        jam_kembali: "17:00",
        status: "DISETUJUI",
        pengurus_approved_by: user?.name || user?.email || "Admin",
        pengurus_approved_at: new Date().toISOString(),
      });
      if (error) throw error;

      setFeedback(`Pengajuan izin untuk "${student.name}" berhasil dicatat.`);
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan pengajuan izin.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function statusBadge(status: string) {
    if (status.startsWith("PENDING")) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <Clock className="h-3 w-3" />
          Menunggu ACC
        </span>
      );
    }
    if (status === "DISETUJUI") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
          <CheckCircle2 className="h-3 w-3" />
          Disetujui
        </span>
      );
    }
    if (status === "KELUAR") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          <LogOut className="h-3 w-3" />
          Sedang Pulang
        </span>
      );
    }
    if (status === "KEMBALI") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <LogIn className="h-3 w-3" />
          Sudah Kembali
        </span>
      );
    }
    if (status === "TERLAMBAT") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" />
          Terlambat
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {status}
      </span>
    );
  }

  return (
    <AdminShell title="Perizinan & Pulang">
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
                KESANTRIAN &amp; KETERTIBAN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Izin &amp; Perpulangan Santri
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat Pengajuan Izin</span>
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
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL PENGAJUAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <FileCheck2 className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Izin</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Riwayat tercatat</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Database
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                MENUNGGU ACC
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Clock className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.pending}
              </span>
              <span className="text-xs font-bold text-white/90">Antrean</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Perlu persetujuan
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                Pending
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                SEDANG PULANG
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <LogOut className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.keluar}
              </span>
              <span className="text-xs font-bold text-white/90">Santri</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Di luar asrama</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Aktif
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                SUDAH KEMBALI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.kembali}
              </span>
              <span className="text-xs font-bold text-white/90">Selesai</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Tepat waktu</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Tuntas
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-4 text-white shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-white/90 uppercase">
                TERLAMBAT / TOLAK
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.terlambatOrDitolak}
              </span>
              <span className="text-xs font-bold text-white/90">Kasus</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Perlu perhatian</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-600">
                Monitor
              </span>
            </div>
          </div>
        </section>

        {/* Search & Filter Row */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari santri, NIS, alasan, atau penjemput..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "PENDING", label: "Menunggu ACC" },
                { id: "DISETUJUI", label: "Disetujui" },
                { id: "KELUAR", label: "Sedang Pulang" },
                { id: "KEMBALI", label: "Kembali" },
                { id: "TERLAMBAT", label: "Terlambat" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`rounded-xl px-3 py-1.5 font-bold transition ${
                  statusFilter === pill.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {pill.label}
              </button>
            ))}

            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="PULANG">Pulang</option>
              <option value="KELUAR">Izin Keluar</option>
              <option value="SAKIT">Sakit</option>
            </select>
          </div>
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Santri</th>
                  <th className="px-3 py-3">Kategori &amp; Alasan</th>
                  <th className="px-3 py-3">Penjemput</th>
                  <th className="px-3 py-3">Jadwal Izin</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat data perizinan santri...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Belum ada data izin perpulangan yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr
                      key={r.id_izin}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {r.student_name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          NIS: {r.student_nis || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                          {r.kategori}
                        </span>
                        <p className="mt-1 max-w-xs truncate text-[11px] text-slate-600 dark:text-slate-300">
                          {r.alasan || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {r.penjemput_nama || "-"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {r.penjemput_hubungan}{" "}
                          {r.penjemput_kontak ? `• ${r.penjemput_kontak}` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {r.tgl_mulai || "-"} → {r.tgl_kembali || "-"}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {statusBadge(r.status)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {r.status.startsWith("PENDING") && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateStatus(
                                    r.id_izin,
                                    "DISETUJUI",
                                    "Disetujui"
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                <Check className="h-3 w-3" />
                                Setujui
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateStatus(
                                    r.id_izin,
                                    "DITOLAK",
                                    "Ditolak"
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                              >
                                <XCircle className="h-3 w-3" />
                                Tolak
                              </button>
                            </>
                          )}
                          {r.status === "DISETUJUI" && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(
                                  r.id_izin,
                                  "KELUAR",
                                  "Sedang Pulang"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                            >
                              <LogOut className="h-3 w-3" />
                              Catat Keluar
                            </button>
                          )}
                          {r.status === "KELUAR" && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(
                                  r.id_izin,
                                  "KEMBALI",
                                  "Sudah Kembali"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <LogIn className="h-3 w-3" />
                              Catat Kembali
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Buat Pengajuan Izin */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Buat Pengajuan Izin Santri
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Pilih Santri
                  </label>
                  <select
                    required
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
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
                    Kategori Izin
                  </label>
                  <select
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="PULANG">Pulang</option>
                    <option value="KELUAR">Izin Keluar</option>
                    <option value="SAKIT">Sakit / Berobat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Alasan / Keperluan
                </label>
                <input
                  type="text"
                  required
                  value={formAlasan}
                  onChange={(e) => setFormAlasan(e.target.value)}
                  placeholder="Contoh: Acara keluarga / kontrol kesehatan"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Penjemput
                  </label>
                  <input
                    type="text"
                    required
                    value={formPenjemput}
                    onChange={(e) => setFormPenjemput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Hubungan
                  </label>
                  <input
                    type="text"
                    value={formHubungan}
                    onChange={(e) => setFormHubungan(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    No. HP / WA
                  </label>
                  <input
                    type="text"
                    value={formKontak}
                    onChange={(e) => setFormKontak(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={formTglMulai}
                    onChange={(e) => setFormTglMulai(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={formTglKembali}
                    onChange={(e) => setFormTglKembali(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan & Setujui"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
