"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

interface KedisiplinanLog {
  record_id: string;
  student_id: string;
  student_name: string;
  nis: string;
  nama_pelanggaran: string;
  kategori: string;
  poin: number;
  tanggal: string;
  lokasi: string;
  bentuk_tazir: string;
  kronologi: string;
  status_tazir: string;
  nama_pencatat: string;
}

interface KedisiplinanRule {
  rule_id: string;
  kode_pasal: string;
  nama_pelanggaran: string;
  kategori: string;
  poin_default: number;
  rekomendasi_tazir: string;
  status: string;
}

interface StudentOption {
  student_id: string;
  nis: string;
  name: string;
  gender: string;
}

type ActiveTab = "logs" | "master";

export default function KedisiplinanPage() {
  const { user } = useAuth();
  const { showToast, confirmAction } = useUiFeedback();
  const [logs, setLogs] = useState<KedisiplinanLog[]>([]);
  const [rules, setRules] = useState<KedisiplinanRule[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<ActiveTab>("logs");
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [formStudentId, setFormStudentId] = useState("");
  const [formRuleId, setFormRuleId] = useState("");
  const [formNamaPelanggaran, setFormNamaPelanggaran] = useState("");
  const [formKategori, setFormKategori] = useState("RINGAN");
  const [formPoin, setFormPoin] = useState(5);
  const [formTanggal, setFormTanggal] = useState("");
  const [formLokasi, setFormLokasi] = useState("");
  const [formBentukTazir, setFormBentukTazir] = useState("");
  const [formKronologi, setFormKronologi] = useState("");

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [logsRes, rulesRes, studentsRes] = await Promise.all([
        supabase
          .from("kedisiplinan_logs")
          .select("*")
          .order("tanggal", { ascending: false }),
        supabase
          .from("kedisiplinan_master")
          .select("*")
          .order("urutan", { ascending: true }),
        supabase
          .from("students")
          .select("student_id, nis, name, gender")
          .order("name", { ascending: true }),
      ]);

      if (!logsRes.error && Array.isArray(logsRes.data)) {
        setLogs(
          logsRes.data.map((r) => ({
            record_id: String(r.record_id || r.id || ""),
            student_id: String(r.student_id || ""),
            student_name: String(r.student_name || "Santri"),
            nis: String(r.nis || ""),
            nama_pelanggaran: String(r.nama_pelanggaran || ""),
            kategori: String(r.kategori || "RINGAN").toUpperCase(),
            poin: Number(r.poin) || 0,
            tanggal: String(r.tanggal || ""),
            lokasi: String(r.lokasi || ""),
            bentuk_tazir: String(r.bentuk_tazir || ""),
            kronologi: String(r.kronologi || ""),
            status_tazir: String(r.status_tazir || "SEDANG_TAZIR").toUpperCase(),
            nama_pencatat: String(r.nama_pencatat || ""),
          }))
        );
      }

      if (!rulesRes.error && Array.isArray(rulesRes.data)) {
        setRules(
          rulesRes.data.map((r) => ({
            rule_id: String(r.rule_id || r.id || ""),
            kode_pasal: String(r.kode_pasal || ""),
            nama_pelanggaran: String(r.nama_pelanggaran || ""),
            kategori: String(r.kategori || "RINGAN").toUpperCase(),
            poin_default: Number(r.poin_default) || 5,
            rekomendasi_tazir: String(r.rekomendasi_tazir || ""),
            status: String(r.status || "AKTIF").toUpperCase(),
          }))
        );
      }

      if (!studentsRes.error && Array.isArray(studentsRes.data)) {
        setStudents(
          studentsRes.data.map((s) => ({
            student_id: String(s.student_id || ""),
            nis: String(s.nis || ""),
            name: String(s.name || ""),
            gender: String(s.gender || "PUTRA"),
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

  const summary = useMemo(() => {
    const total = logs.length;
    const sedangTazir = logs.filter(
      (l) => l.status_tazir === "SEDANG_TAZIR"
    ).length;
    const tuntas = logs.filter((l) => l.status_tazir === "TUNTAS").length;
    const berat = logs.filter((l) => l.kategori === "BERAT").length;
    return { total, sedangTazir, tuntas, berat };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (kategoriFilter !== "ALL" && l.kategori !== kategoriFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && l.status_tazir !== statusFilter) {
        return false;
      }
      if (q) {
        const hit =
          l.student_name.toLowerCase().includes(q) ||
          l.nis.toLowerCase().includes(q) ||
          l.nama_pelanggaran.toLowerCase().includes(q) ||
          l.bentuk_tazir.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [logs, kategoriFilter, statusFilter, search]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (kategoriFilter !== "ALL" && r.kategori !== kategoriFilter) {
        return false;
      }
      if (q) {
        return (
          r.nama_pelanggaran.toLowerCase().includes(q) ||
          r.kode_pasal.toLowerCase().includes(q) ||
          r.rekomendasi_tazir.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rules, kategoriFilter, search]);

  function openCreateModal() {
    const firstRule = rules[0];
    setFormStudentId(students[0]?.student_id || "");
    setFormRuleId(firstRule?.rule_id || "");
    setFormNamaPelanggaran(firstRule?.nama_pelanggaran || "");
    setFormKategori(firstRule?.kategori || "RINGAN");
    setFormPoin(firstRule?.poin_default || 5);
    setFormBentukTazir(firstRule?.rekomendasi_tazir || "");
    setFormTanggal(new Date().toISOString().slice(0, 10));
    setFormLokasi("");
    setFormKronologi("");
    setModalOpen(true);
  }

  function handleRuleChange(ruleId: string) {
    setFormRuleId(ruleId);
    const rule = rules.find((r) => r.rule_id === ruleId);
    if (rule) {
      setFormNamaPelanggaran(rule.nama_pelanggaran);
      setFormKategori(rule.kategori);
      setFormPoin(rule.poin_default);
      setFormBentukTazir(rule.rekomendasi_tazir);
    }
  }

  async function handleCreateLog(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    const student = students.find((s) => s.student_id === formStudentId);
    if (!supabase || !student) return;

    setSaving(true);
    try {
      const { error } = await supabase.from("kedisiplinan_logs").insert({
        record_id: `KDP-${Date.now()}`,
        student_id: student.student_id,
        student_name: student.name,
        nis: student.nis,
        gender: student.gender,
        rule_id: formRuleId || null,
        nama_pelanggaran: formNamaPelanggaran.trim(),
        kategori: formKategori,
        poin: Number(formPoin) || 0,
        tanggal: formTanggal,
        lokasi: formLokasi.trim(),
        bentuk_tazir: formBentukTazir.trim(),
        kronologi: formKronologi.trim(),
        status_tazir: "SEDANG_TAZIR",
        nama_pencatat: user?.name || user?.email || "Admin",
      });
      if (error) throw error;

      setFeedback(`Catatan pelanggaran untuk "${student.name}" berhasil disimpan.`);
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan catatan pelanggaran.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function markTuntas(log: KedisiplinanLog) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("kedisiplinan_logs")
      .update({
        status_tazir: "TUNTAS",
        tanggal_tuntas: new Date().toISOString().slice(0, 10),
      })
      .eq("record_id", log.record_id);

    if (error) {
      showToast(`Gagal memperbarui status ta'zir: ${error.message}`, "error");
      return;
    }
    const msg = `Ta'zir untuk "${log.student_name}" ditandai tuntas.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  async function deleteLog(log: KedisiplinanLog) {
    const ok = await confirmAction({
      title: "Hapus Catatan Pelanggaran",
      message: `Hapus catatan pelanggaran "${log.student_name}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("kedisiplinan_logs")
      .delete()
      .eq("record_id", log.record_id);

    if (error) {
      showToast(`Gagal menghapus catatan: ${error.message}`, "error");
      return;
    }
    const msg = `Catatan pelanggaran "${log.student_name}" dihapus.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  function kategoriBadge(kategori: string) {
    if (kategori === "BERAT") {
      return (
        <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          BERAT
        </span>
      );
    }
    if (kategori === "SEDANG") {
      return (
        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          SEDANG
        </span>
      );
    }
    return (
      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
        RINGAN
      </span>
    );
  }

  return (
    <AdminShell title="Kedisiplinan">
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
                Kedisiplinan &amp; Tarbiyah Santri
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Pelanggaran</span>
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

        {/* 4 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL CATATAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Shield className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Catatan</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Riwayat tarbiyah</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Log Aktif
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                SEDANG TA&apos;ZIR
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <ClipboardList className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.sedangTazir}
              </span>
              <span className="text-xs font-bold text-white/90">Berjalan</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Dalam pembinaan
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                Proses
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TUNTAS TA&apos;ZIR
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.tuntas}
              </span>
              <span className="text-xs font-bold text-white/90">Selesai</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Pembinaan tuntas</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Tuntas
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                PELANGGARAN BERAT
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.berat}
              </span>
              <span className="text-xs font-bold text-white/90">Kasus</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Perlu tindak lanjut
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-600">
                Prioritas
              </span>
            </div>
          </div>
        </section>

        {/* Tab & Filter Bar */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTab("logs")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  tab === "logs"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Log Pelanggaran ({logs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("master")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  tab === "master"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Master Pasal ({rules.length})</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari santri, pasal, ta'zir..."
                className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="RINGAN">Ringan</option>
              <option value="SEDANG">Sedang</option>
              <option value="BERAT">Berat</option>
            </select>

            {tab === "logs" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="ALL">Semua Status</option>
                <option value="SEDANG_TAZIR">Sedang Ta&apos;zir</option>
                <option value="TUNTAS">Tuntas</option>
              </select>
            )}
          </div>
        </section>

        {/* Table Content */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {tab === "logs" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                    <th className="px-5 py-3">Santri</th>
                    <th className="px-3 py-3">Pelanggaran &amp; Lokasi</th>
                    <th className="px-3 py-3">Kategori &amp; Poin</th>
                    <th className="px-3 py-3">Bentuk Ta&apos;zir</th>
                    <th className="px-3 py-3">Tanggal</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-xs text-slate-400"
                      >
                        Memuat log kedisiplinan santri...
                      </td>
                    </tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-xs text-slate-400"
                      >
                        Belum ada catatan pelanggaran yang sesuai.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((l) => (
                      <tr
                        key={l.record_id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {l.student_name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            NIS: {l.nis || "-"}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {l.nama_pelanggaran}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {l.lokasi || "Area Pondok"}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {kategoriBadge(l.kategori)}
                            <span className="font-extrabold text-slate-700 dark:text-slate-200">
                              +{l.poin} poin
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300">
                          {l.bentuk_tazir || "-"}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {l.tanggal || "-"}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          {l.status_tazir === "TUNTAS" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              Tuntas
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                              Sedang Ta&apos;zir
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {l.status_tazir !== "TUNTAS" && (
                              <button
                                type="button"
                                onClick={() => void markTuntas(l)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Tuntaskan
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void deleteLog(l)}
                              aria-label="Hapus catatan"
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                    <th className="px-5 py-3">Kode</th>
                    <th className="px-3 py-3">Nama Pelanggaran</th>
                    <th className="px-3 py-3">Kategori</th>
                    <th className="px-3 py-3">Poin</th>
                    <th className="px-5 py-3">Rekomendasi Ta&apos;zir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRules.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-xs text-slate-400"
                      >
                        Belum ada data master pasal kedisiplinan.
                      </td>
                    </tr>
                  ) : (
                    filteredRules.map((r) => (
                      <tr key={r.rule_id}>
                        <td className="px-5 py-3 font-bold text-indigo-600">
                          {r.kode_pasal || "-"}
                        </td>
                        <td className="px-3 py-3 font-bold text-slate-900 dark:text-white">
                          {r.nama_pelanggaran}
                        </td>
                        <td className="px-3 py-3">{kategoriBadge(r.kategori)}</td>
                        <td className="px-3 py-3 font-extrabold text-slate-700 dark:text-slate-200">
                          {r.poin_default}
                        </td>
                        <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                          {r.rekomendasi_tazir || "-"}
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

      {/* Modal Catat Pelanggaran */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Catat Pelanggaran &amp; Ta&apos;zir
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLog} className="space-y-3.5 text-xs">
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

              {rules.length > 0 && (
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Pilih Pasal Pelanggaran
                  </label>
                  <select
                    value={formRuleId}
                    onChange={(e) => handleRuleChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="">-- Input Manual --</option>
                    {rules.map((r) => (
                      <option key={r.rule_id} value={r.rule_id}>
                        [{r.kode_pasal || r.kategori}] {r.nama_pelanggaran} (
                        {r.poin_default} poin)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Nama Pelanggaran
                </label>
                <input
                  type="text"
                  required
                  value={formNamaPelanggaran}
                  onChange={(e) => setFormNamaPelanggaran(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Kategori
                  </label>
                  <select
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="RINGAN">Ringan</option>
                    <option value="SEDANG">Sedang</option>
                    <option value="BERAT">Berat</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Poin
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formPoin}
                    onChange={(e) => setFormPoin(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={formTanggal}
                    onChange={(e) => setFormTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Lokasi
                  </label>
                  <input
                    type="text"
                    value={formLokasi}
                    onChange={(e) => setFormLokasi(e.target.value)}
                    placeholder="Contoh: Masjid / Asrama"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Bentuk Ta&apos;zir
                  </label>
                  <input
                    type="text"
                    value={formBentukTazir}
                    onChange={(e) => setFormBentukTazir(e.target.value)}
                    placeholder="Contoh: Membaca istighfar / piket"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Kronologi / Catatan
                </label>
                <textarea
                  rows={2}
                  value={formKronologi}
                  onChange={(e) => setFormKronologi(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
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
                  className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Catatan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
