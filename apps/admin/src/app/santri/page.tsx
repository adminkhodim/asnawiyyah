"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  Pencil,
  RefreshCw,
  School,
  Search,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface StudentRecord {
  student_id: string;
  nis: string;
  nik: string;
  name: string;
  gender: string;
  birth_date: string;
  program: string;
  kelas_sekolah: string;
  status: string;
  photo_url?: string;
}

const EMPTY_FORM: StudentRecord = {
  student_id: "",
  nis: "",
  nik: "",
  name: "",
  gender: "PUTRA",
  birth_date: "",
  program: "Tahfidz Anak",
  kelas_sekolah: "",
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

function shortGenderLabel(gender: string): "L" | "P" {
  return isPutriGender(gender) ? "P" : "L";
}

export default function DataSantriPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [programFilter, setProgramFilter] = useState("ALL");
  const [kelasFilter, setKelasFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StudentRecord>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [kelasModalOpen, setKelasModalOpen] = useState(false);
  const [bulkKelasTarget, setBulkKelasTarget] = useState("");
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");
  const [updatingKelas, setUpdatingKelas] = useState(false);

  const loadStudents = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .order("name", { ascending: true });

      if (!error && Array.isArray(data)) {
        const normalized: StudentRecord[] = data.map((s) => ({
          student_id: String(s.student_id || s.id || ""),
          nis: String(s.nis || ""),
          nik: String(s.nik || ""),
          name: String(s.name || ""),
          gender: String(s.gender || "L").toUpperCase(),
          birth_date: String(s.birth_date || ""),
          program: String(s.program || "Tahfidz"),
          kelas_sekolah: String(s.kelas_sekolah || s.kelas || ""),
          status: String(s.status || "ACTIVE").toUpperCase(),
          photo_url: s.photo_url ? String(s.photo_url) : "",
        }));
        setStudents(normalized);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadStudents(false);
    });
    return () => cancelAnimationFrame(id);
  }, [loadStudents]);

  const programs = useMemo(
    () =>
      Array.from(
        new Set(students.map((s) => s.program).filter(Boolean))
      ).sort(),
    [students]
  );

  const kelasList = useMemo(
    () =>
      Array.from(
        new Set(students.map((s) => s.kelas_sekolah).filter(Boolean))
      ).sort(),
    [students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.nis.toLowerCase().includes(q) &&
        !s.nik.toLowerCase().includes(q) &&
        !s.student_id.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (genderFilter === "L" && !isPutraGender(s.gender)) return false;
      if (genderFilter === "P" && !isPutriGender(s.gender)) return false;
      if (programFilter !== "ALL" && s.program !== programFilter) return false;
      if (kelasFilter !== "ALL" && s.kelas_sekolah !== kelasFilter) return false;
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      return true;
    });
  }, [students, search, genderFilter, programFilter, kelasFilter, statusFilter]);

  const summary = useMemo(() => {
    const total = students.length;
    const putra = students.filter((s) => isPutraGender(s.gender)).length;
    const putri = students.filter((s) => isPutriGender(s.gender)).length;
    const aktif = students.filter(
      (s) => s.status === "ACTIVE" || s.status === "AKTIF"
    ).length;
    return { total, putra, putri, aktif };
  }, [students]);

  const kelasStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of students) {
      const k = s.kelas_sekolah.trim() || "Belum Diatur";
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [students]);

  const allFilteredSelected =
    filtered.length > 0 &&
    filtered.every((s) => selectedIds.includes(s.student_id));

  function toggleSelectAllFiltered() {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((s) => s.student_id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filtered.map((s) => s.student_id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleBulkUpdateKelas(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    const target = bulkKelasTarget.trim();
    if (!supabase || !target || selectedIds.length === 0) return;

    setUpdatingKelas(true);
    try {
      const { error } = await supabase
        .from("students")
        .update({ kelas_sekolah: target })
        .in("student_id", selectedIds);
      if (error) throw error;
      setFeedback(
        `Berhasil memindahkan ${selectedIds.length} santri ke "${target}".`
      );
      setSelectedIds([]);
      setBulkKelasTarget("");
      setKelasModalOpen(false);
      await loadStudents(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui kelas santri secara massal.",
        "error"
      );
    } finally {
      setUpdatingKelas(false);
    }
  }

  async function handleRenameKelas(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    const fromVal = renameFrom.trim();
    const toVal = renameTo.trim();
    if (!supabase || !fromVal || !toVal) return;

    setUpdatingKelas(true);
    try {
      const { error } = await supabase
        .from("students")
        .update({ kelas_sekolah: toVal })
        .eq("kelas_sekolah", fromVal);
      if (error) throw error;
      setFeedback(`Nama kelas "${fromVal}" diubah menjadi "${toVal}".`);
      setRenameFrom("");
      setRenameTo("");
      await loadStudents(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal mengganti nama kelas & sekolah.",
        "error"
      );
    } finally {
      setUpdatingKelas(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      student_id: `STD-${String(students.length + 1).padStart(3, "0")}`,
    });
    setModalOpen(true);
  }

  function openEditModal(student: StudentRecord) {
    setEditingId(student.student_id);
    setForm({ ...student });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload = {
        student_id: form.student_id.trim(),
        nis: form.nis.trim(),
        nik: form.nik.trim(),
        name: form.name.trim(),
        gender: form.gender,
        birth_date: form.birth_date || null,
        program: form.program.trim(),
        kelas_sekolah: form.kelas_sekolah.trim(),
        status: form.status,
      };

      if (editingId) {
        const { error } = await supabase
          .from("students")
          .update(payload)
          .eq("student_id", editingId);
        if (error) throw error;
        setFeedback(`Data santri "${payload.name}" berhasil diperbarui.`);
      } else {
        const { error } = await supabase.from("students").insert(payload);
        if (error) throw error;
        setFeedback(`Santri baru "${payload.name}" berhasil ditambahkan.`);
      }

      setModalOpen(false);
      await loadStudents(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan data santri ke database.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(student: StudentRecord) {
    const ok = await confirmAction({
      title: "Hapus Data Santri",
      message: `Hapus data santri "${student.name}" (${student.nis})?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) {
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("students")
      .delete()
      .eq("student_id", student.student_id);

    if (error) {
      showToast(`Gagal menghapus santri: ${error.message}`, "error");
      return;
    }
    setFeedback(`Data santri "${student.name}" telah dihapus.`);
    showToast(`Data santri "${student.name}" telah dihapus.`, "success");
    await loadStudents(false);
  }

  return (
    <AdminShell title="Data Santri">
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
                DASHBOARD ADMIN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Master Data Santri
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setKelasModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <School className="h-3.5 w-3.5" />
              <span>Kelola Kelas &amp; Sekolah</span>
            </button>
            <Link
              href="/program"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Kelola Program</span>
            </Link>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Tambah Santri</span>
            </button>
            <button
              type="button"
              onClick={() => void loadStudents(true)}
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
                TOTAL SANTRI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Santri ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Total database</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Data Induk
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                SANTRI PUTRA (L)
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-xs font-extrabold">
                ♂
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.putra}
              </span>
              <span className="text-xs font-bold text-white/90">Ikhwan</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Asrama Putra</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Putra
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                SANTRI PUTRI (P)
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-xs font-extrabold">
                ♀
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.putri}
              </span>
              <span className="text-xs font-bold text-white/90">Akhwat</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">Asrama Putri</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-600">
                Putri
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                SANTRI AKTIF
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
              <span className="text-[10px] text-white/85">
                Status aktif mondok
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Aktif
              </span>
            </div>
          </div>
        </section>

        {/* Search & Filter Row */}
        <section className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Nama, NIS, atau NIK Santri..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-2"
          >
            <option value="ALL">Semua Gender</option>
            <option value="L">Putra (L)</option>
            <option value="P">Putri (P)</option>
          </select>

          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-2"
          >
            <option value="ALL">Semua Program</option>
            {programs.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-2"
          >
            <option value="ALL">Semua Kelas &amp; Sekolah</option>
            {kelasList.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:col-span-1"
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="LULUS">Lulus</option>
            <option value="CUTI">Cuti</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>
        </section>

        {/* Data Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-sky-600" />
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                MASTER DATA SANTRI
              </h2>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setKelasModalOpen(true)}
                  className="ml-2 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-indigo-700"
                >
                  <School className="h-3 w-3" />
                  <span>Ubah Kelas ({selectedIds.length} terpilih)</span>
                </button>
              )}
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              {filtered.length} Santri
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="Pilih semua santri"
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  <th className="px-3 py-3">No</th>
                  <th className="px-3 py-3">Foto</th>
                  <th className="px-3 py-3">Nama Santri</th>
                  <th className="px-3 py-3">NIS</th>
                  <th className="px-3 py-3">NIK</th>
                  <th className="px-3 py-3 text-center">L/P</th>
                  <th className="px-3 py-3">Tgl Lahir</th>
                  <th className="px-3 py-3">Program</th>
                  <th className="px-3 py-3">Kelas &amp; Sekolah</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat data santri dari Supabase...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-10 text-center text-xs text-slate-400"
                    >
                      Tidak ada data santri yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s, idx) => (
                    <tr
                      key={s.student_id || idx}
                      className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30 ${
                        selectedIds.includes(s.student_id)
                          ? "bg-indigo-50/40 dark:bg-indigo-950/20"
                          : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.student_id)}
                          onChange={() => toggleSelectOne(s.student_id)}
                          aria-label={`Pilih ${s.name}`}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                          {s.photo_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={s.photo_url}
                              alt={s.name}
                              className="h-full w-full object-cover" referrerPolicy="no-referrer"
                            />
                          ) : (
                            <User className="h-4 w-4" />
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {s.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          ID: {s.student_id}
                        </p>
                      </td>
                      <td className="px-3 py-3 font-bold text-sky-700 dark:text-sky-400">
                        {s.nis || "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {s.nik || "-"}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-extrabold ${
                            isPutriGender(s.gender)
                              ? "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300"
                              : "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300"
                          }`}
                        >
                          {shortGenderLabel(s.gender)}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {s.birth_date || "-"}
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-block rounded-lg bg-cyan-50 px-2.5 py-1 text-[11px] font-bold text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                          {s.program || "-"}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {s.kelas_sekolah || "-"}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            s.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {s.status === "ACTIVE" ? "Aktif" : s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            aria-label={`Edit ${s.name}`}
                            className="rounded-lg p-1.5 text-amber-600 transition hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(s)}
                            aria-label={`Hapus ${s.name}`}
                            className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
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

      {/* Modal Kelola Kelas & Sekolah */}
      {kelasModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Kelola Kelas &amp; Sekolah
                </h3>
                <p className="text-[11px] text-slate-500">
                  Daftar kelas aktif, ubah nama kelas, atau pindah kelas massal
                  untuk santri terpilih.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKelasModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedIds.length > 0 && (
              <form
                onSubmit={handleBulkUpdateKelas}
                className="mb-5 space-y-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs dark:border-indigo-900/50 dark:bg-indigo-950/30"
              >
                <p className="font-extrabold text-indigo-800 dark:text-indigo-300">
                  Pindah Kelas Massal ({selectedIds.length} santri dipilih)
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    required
                    value={bulkKelasTarget}
                    onChange={(e) => setBulkKelasTarget(e.target.value)}
                    placeholder="Masukkan nama kelas & sekolah tujuan..."
                    className="min-w-[220px] flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 outline-none focus:border-indigo-500 dark:border-indigo-800 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={updatingKelas}
                    className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {updatingKelas ? "Memproses..." : "Terapkan"}
                  </button>
                </div>
              </form>
            )}

            <form
              onSubmit={handleRenameKelas}
              className="mb-5 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-800/50"
            >
              <p className="font-extrabold text-slate-700 dark:text-slate-200">
                Ubah Nama Kelas / Sekolah
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  required
                  value={renameFrom}
                  onChange={(e) => setRenameFrom(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">Pilih kelas asal...</option>
                  {kelasList.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={renameTo}
                  onChange={(e) => setRenameTo(e.target.value)}
                  placeholder="Nama kelas baru..."
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="submit"
                  disabled={updatingKelas}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  Simpan Nama
                </button>
              </div>
            </form>

            <div className="space-y-2">
              <p className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
                Sebaran Kelas &amp; Sekolah ({kelasStats.length})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {kelasStats.map(([namaKelas, count]) => (
                  <div
                    key={namaKelas}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs dark:border-slate-700"
                  >
                    <span className="truncate font-bold text-slate-800 dark:text-slate-100">
                      {namaKelas}
                    </span>
                    <span className="ml-2 shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {count} santri
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setKelasModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Santri */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Data Santri" : "Tambah Santri Baru"}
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
                    ID Santri
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingId)}
                    value={form.student_id}
                    onChange={(e) =>
                      setForm({ ...form, student_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-emerald-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    NIS
                  </label>
                  <input
                    type="text"
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Nama Lengkap Santri
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    NIK
                  </label>
                  <input
                    type="text"
                    value={form.nik}
                    onChange={(e) => setForm({ ...form, nik: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={form.birth_date}
                    onChange={(e) =>
                      setForm({ ...form, birth_date: e.target.value })
                    }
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
                    value={isPutriGender(form.gender) ? "PUTRI" : "PUTRA"}
                    onChange={(e) =>
                      setForm({ ...form, gender: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="PUTRA">Putra (L)</option>
                    <option value="PUTRI">Putri (P)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Program
                  </label>
                  <input
                    type="text"
                    value={form.program}
                    onChange={(e) =>
                      setForm({ ...form, program: e.target.value })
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
                    <option value="LULUS">Lulus</option>
                    <option value="CUTI">Cuti</option>
                    <option value="NONAKTIF">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Kelas &amp; Sekolah
                </label>
                <input
                  type="text"
                  value={form.kelas_sekolah}
                  onChange={(e) =>
                    setForm({ ...form, kelas_sekolah: e.target.value })
                  }
                  placeholder="Contoh: Kelas 3 SDIU Asnawiyyah"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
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
    </AdminShell>
  );
}
