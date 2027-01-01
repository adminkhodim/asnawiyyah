"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import {
  deleteEmployeeFromGas,
  fetchEmployeesFromGas,
  saveEmployeeToGas,
} from "@/lib/api";
import { getSupabaseClient } from "@/lib/supabase";

interface PegawaiRecord {
  employee_id: string;
  nama: string;
  nip: string;
  gender: string;
  jabatan: string;
  spesialisasi: string;
  telepon: string;
  email: string;
  status: string;
}

const EMPTY_FORM: PegawaiRecord = {
  employee_id: "",
  nama: "",
  nip: "",
  gender: "L",
  jabatan: "Pengajar",
  spesialisasi: "",
  telepon: "",
  email: "",
  status: "ACTIVE",
};

function isPutraGender(gender: string): boolean {
  const g = gender.trim().toUpperCase();
  return g === "L" || g === "PUTRA" || g === "LAKI-LAKI" || g === "IKHWAN";
}

function isPutriGender(gender: string): boolean {
  const g = gender.trim().toUpperCase();
  return g === "P" || g === "PUTRI" || g === "PEREMPUAN" || g === "AKHWAT";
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

export default function DataPegawaiPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<PegawaiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [jabatanFilter, setJabatanFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PegawaiRecord>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [userEmails, setUserEmails] = useState<Set<string>>(new Set());
  const [syncingAccounts, setSyncingAccounts] = useState(false);

  async function openSyncWizard() {
    setSyncModalOpen(true);
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase.from("users").select("email");
    const emailSet = new Set<string>();
    if (Array.isArray(data)) {
      for (const u of data) {
        if (u.email) emailSet.add(String(u.email).trim().toLowerCase());
      }
    }
    setUserEmails(emailSet);
  }

  function inferRoleFromJabatan(jabatan: string): string {
    const j = jabatan.toLowerCase();
    if (j.includes("bendahara") || j.includes("keuangan")) return "BENDAHARA";
    if (j.includes("tu") || j.includes("tata usaha") || j.includes("administrasi")) {
      return "EDITOR";
    }
    if (j.includes("musyrif") || j.includes("pembina") || j.includes("pengasuh")) {
      return "PENGASUH";
    }
    if (j.includes("kepala") || j.includes("pimpinan")) return "ADMIN";
    return "ASATIDZ";
  }

  const unsyncedPegawai = useMemo(
    () =>
      items.filter(
        (p) => p.email.trim() && !userEmails.has(p.email.trim().toLowerCase())
      ),
    [items, userEmails]
  );

  async function handleSyncAccounts() {
    const supabase = getSupabaseClient();
    if (!supabase || unsyncedPegawai.length === 0) return;
    setSyncingAccounts(true);
    try {
      const rows = unsyncedPegawai.map((p) => ({
        user_id: `USR_${p.employee_id.replace(/[^a-zA-Z0-9]/g, "")}`,
        employee_id: p.employee_id,
        name: p.nama,
        email: p.email.trim(),
        phone: p.telepon || null,
        role: inferRoleFromJabatan(p.jabatan),
        status: p.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED",
      }));
      const { error } = await supabase
        .from("users")
        .upsert(rows, { onConflict: "user_id" });
      if (error) throw error;
      showToast(
        `${rows.length} akun pegawai berhasil disinkronkan ke tabel users.`,
        "success"
      );
      setSyncModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyinkronkan akun pegawai.",
        "error"
      );
    } finally {
      setSyncingAccounts(false);
    }
  }

  function exportExcel() {
    if (filtered.length === 0) {
      showToast("Tidak ada data pegawai untuk diekspor.", "warning");
      return;
    }
    const rowsHtml = filtered
      .map(
        (p, i) =>
          `<tr><td>${i + 1}</td><td>${p.nama}</td><td>${p.nip || "-"}</td><td>${
            isPutriGender(p.gender) ? "Perempuan" : "Laki-laki"
          }</td><td>${p.jabatan}</td><td>${p.spesialisasi || "-"}</td><td>${
            p.telepon || "-"
          }</td><td>${p.email || "-"}</td><td>${p.status}</td></tr>`
      )
      .join("");
    const html = `<html><head><meta charset="utf-8"/></head><body><table border="1"><thead><tr><th>No</th><th>Nama</th><th>NIP</th><th>Gender</th><th>Jabatan</th><th>Spesialisasi</th><th>Telepon</th><th>Email</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
    const blob = new Blob([html], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pegawai-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Data pegawai berhasil diekspor (.xls).", "success");
  }

  function exportCsv() {
    if (filtered.length === 0) {
      showToast("Tidak ada data pegawai untuk diekspor.", "warning");
      return;
    }
    const header =
      "Nama,NIP,Gender,Jabatan,Spesialisasi,Telepon,Email,Status\n";
    const body = filtered
      .map(
        (p) =>
          `"${p.nama}","${p.nip}","${p.gender}","${p.jabatan}","${p.spesialisasi}","${p.telepon}","${p.email}","${p.status}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pegawai-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Data pegawai berhasil diekspor (.csv).", "success");
  }

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();

    try {
      let loaded: PegawaiRecord[] = [];
      if (supabase) {
        const { data, error } = await supabase
          .from("pegawai")
          .select("*")
          .order("nama", { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          loaded = data.map((p, idx) => ({
            employee_id: String(p.employee_id || p.id || `PEG-${idx}`),
            nama: String(p.nama || p.name || "Pegawai"),
            nip: String(p.nip || ""),
            gender: String(p.gender || "L").toUpperCase(),
            jabatan: String(p.jabatan || "Pengajar"),
            spesialisasi: String(p.spesialisasi || ""),
            telepon: String(p.telepon || p.phone || ""),
            email: String(p.email || ""),
            status: String(p.status || "ACTIVE").toUpperCase(),
          }));
        }
      }

      if (loaded.length === 0) {
        loaded = await fetchEmployeesFromGas();
      }

      setItems(loaded);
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

  const jabatanList = useMemo(
    () =>
      Array.from(
        new Set(items.map((i) => i.jabatan).filter(Boolean))
      ).sort(),
    [items]
  );

  const summary = useMemo(() => {
    const total = items.length;
    const putra = items.filter((i) => isPutraGender(i.gender)).length;
    const putri = items.filter((i) => isPutriGender(i.gender)).length;
    const aktif = items.filter(
      (i) => i.status === "ACTIVE" || i.status === "AKTIF"
    ).length;
    return { total, putra, putri, aktif };
  }, [items]);

  const filtered = (() => {
    const q = search.trim().toLowerCase();
    return items.filter((p) => {
      if (genderFilter === "L" && !isPutraGender(p.gender)) return false;
      if (genderFilter === "P" && !isPutriGender(p.gender)) return false;
      if (jabatanFilter !== "ALL" && p.jabatan !== jabatanFilter) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.nama.toLowerCase().includes(q) ||
          p.nip.toLowerCase().includes(q) ||
          p.jabatan.toLowerCase().includes(q) ||
          p.spesialisasi.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  })();

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      employee_id: `PEG-${Date.now()}`,
    });
    setModalOpen(true);
  }

  function openEditModal(item: PegawaiRecord) {
    setEditingId(item.employee_id);
    setForm({ ...item });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();

    setSaving(true);
    try {
      const payload = {
        employee_id: form.employee_id.trim(),
        nama: form.nama.trim(),
        nip: form.nip.trim(),
        gender: form.gender,
        jabatan: form.jabatan.trim(),
        spesialisasi: form.spesialisasi.trim(),
        telepon: form.telepon.trim(),
        email: form.email.trim(),
        status: form.status,
      };

      let savedVia = "Supabase";
      let sbError: Error | null = null;
      if (supabase) {
        if (editingId) {
          const { error } = await supabase
            .from("pegawai")
            .update(payload)
            .eq("employee_id", editingId);
          if (error) sbError = error;
        } else {
          const { error } = await supabase.from("pegawai").insert(payload);
          if (error) sbError = error;
        }
      } else {
        sbError = new Error("Supabase client tidak tersedia");
      }

      if (sbError) {
        await saveEmployeeToGas(payload);
        savedVia = "Spreadsheet (GAS)";
      }

      setFeedback(
        editingId
          ? `Data pegawai "${payload.nama}" berhasil diperbarui (${savedVia}).`
          : `Pegawai baru "${payload.nama}" berhasil ditambahkan (${savedVia}).`
      );

      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan data pegawai ke database.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: PegawaiRecord) {
    const ok = await confirmAction({
      title: "Hapus Data Pegawai",
      message: `Hapus data pegawai "${item.nama}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();

    try {
      let deletedVia = "Supabase";
      let sbError: Error | null = null;
      if (supabase) {
        const { error } = await supabase
          .from("pegawai")
          .delete()
          .eq("employee_id", item.employee_id);
        if (error) sbError = error;
      } else {
        sbError = new Error("Supabase client tidak tersedia");
      }

      if (sbError) {
        await deleteEmployeeFromGas(item.employee_id);
        deletedVia = "Spreadsheet (GAS)";
      }

      const msg = `Data pegawai "${item.nama}" telah dihapus (${deletedVia}).`;
      setFeedback(msg);
      showToast(msg, "success");
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menghapus data pegawai dari server.",
        "error"
      );
    }
  }

  return (
    <AdminShell title="Data Pegawai & Asatidz">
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
                KEPEGAWAIAN &amp; ASATIDZ
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Data Pegawai &amp; Asatidz
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void openSyncWizard()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Sinkronisasi Akun</span>
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Pegawai</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
                TOTAL PEGAWAI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Briefcase className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Staf</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Pengajar &amp; Pembina
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                SDM Pondok
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                ASATIDZ PUTRA (L)
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-xs font-extrabold">
                ♂
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.putra}
              </span>
              <span className="text-xs font-bold text-white/90">Ustadz</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Dewan Asatidz</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Putra
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                ASATIDZ PUTRI (P)
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-xs font-extrabold">
                ♀
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.putri}
              </span>
              <span className="text-xs font-bold text-white/90">Ustadzah</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Dewan Ustadzah</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-600">
                Putri
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                PEGAWAI AKTIF
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.aktif}
              </span>
              <span className="text-xs font-bold text-white/90">Aktif</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Bertugas aktif</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Aktif
              </span>
            </div>
          </div>
        </section>

        {/* Search & Filter Row */}
        <section className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama pegawai, NIP, jabatan, atau spesialisasi..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-2"
          >
            <option value="ALL">Semua Gender</option>
            <option value="L">Putra (L)</option>
            <option value="P">Putri (P)</option>
          </select>

          <select
            value={jabatanFilter}
            onChange={(e) => setJabatanFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-2"
          >
            <option value="ALL">Semua Jabatan</option>
            {jabatanList.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-2"
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                DIREKTORI PEGAWAI &amp; ASATIDZ
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {filtered.length} Pegawai
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">No</th>
                  <th className="px-3 py-3">Nama Pegawai</th>
                  <th className="px-3 py-3">NIP</th>
                  <th className="px-3 py-3 text-center">L/P</th>
                  <th className="px-3 py-3">Jabatan &amp; Spesialisasi</th>
                  <th className="px-3 py-3">Kontak</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat data pegawai dari Supabase...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Tidak ada data pegawai yang cocok.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p, idx) => (
                    <tr
                      key={p.employee_id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white">
                            {p.nama.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {p.nama}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              ID: {p.employee_id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-bold text-sky-700 dark:text-sky-400">
                        {p.nip || "-"}
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-extrabold ${
                            isPutriGender(p.gender)
                              ? "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300"
                              : "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300"
                          }`}
                        >
                          {isPutriGender(p.gender) ? "P" : "L"}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {p.jabatan}
                        </span>
                        {p.spesialisasi && (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {p.spesialisasi}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="space-y-1">
                          {p.telepon && (
                            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                              <span>{p.telepon}</span>
                              <a
                                href={formatWaLink(p.telepon)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded bg-emerald-50 p-1 text-emerald-600 hover:bg-emerald-100"
                                title="Chat WhatsApp"
                              >
                                <MessageCircle className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                          {p.email && (
                            <p className="flex items-center gap-1 text-[11px] text-slate-400">
                              <Mail className="h-3 w-3" />
                              <span>{p.email}</span>
                            </p>
                          )}
                          {!p.telepon && !p.email && (
                            <span className="text-slate-400">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            p.status === "ACTIVE" || p.status === "AKTIF"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {p.status === "ACTIVE" || p.status === "AKTIF"
                            ? "Aktif"
                            : p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            aria-label={`Edit ${p.nama}`}
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(p)}
                            aria-label={`Hapus ${p.nama}`}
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
        </section>
      </div>

      {/* Modal Tambah / Edit Pegawai */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Data Pegawai" : "Tambah Pegawai / Asatidz"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    NIP / Kode
                  </label>
                  <input
                    type="text"
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Gender
                  </label>
                  <select
                    value={isPutriGender(form.gender) ? "P" : "L"}
                    onChange={(e) =>
                      setForm({ ...form, gender: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="L">Putra (L)</option>
                    <option value="P">Putri (P)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    required
                    value={form.jabatan}
                    onChange={(e) =>
                      setForm({ ...form, jabatan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="NONAKTIF">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Spesialisasi / Bidang
                </label>
                <input
                  type="text"
                  value={form.spesialisasi}
                  onChange={(e) =>
                    setForm({ ...form, spesialisasi: e.target.value })
                  }
                  placeholder="Contoh: Tahfidz Al-Qur'an / Kitab Kuning"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    No. Telepon / WA
                  </label>
                  <input
                    type="text"
                    value={form.telepon}
                    onChange={(e) =>
                      setForm({ ...form, telepon: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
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
                  {saving ? "Menyimpan..." : "Simpan Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Wizard Sinkronisasi Akun Pegawai -> Users */}
      {syncModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Wizard Sinkronisasi Akun Pegawai
                </h3>
                <p className="text-[11px] text-slate-500">
                  Otomatis buatkan akun login di tabel users untuk pegawai yang
                  memiliki email.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              {unsyncedPegawai.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  Semua pegawai yang memiliki email sudah terhubung dengan akun
                  users.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {unsyncedPegawai.map((p) => (
                    <div
                      key={p.employee_id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900 dark:text-white">
                          {p.nama}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {p.email} &bull; {p.jabatan}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                        {inferRoleFromJabatan(p.jabatan)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500">
                {unsyncedPegawai.length} pegawai siap disinkronkan
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSyncModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={syncingAccounts || unsyncedPegawai.length === 0}
                  onClick={() => void handleSyncAccounts()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {syncingAccounts
                    ? "Menyinkronkan..."
                    : "Sinkronkan Sekarang"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
