"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  CalendarRange,
  Clock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface JadwalRecord {
  id: string;
  tipe: "harian" | "mingguan" | "bulanan" | "tahunan";
  waktu: string;
  kegiatan: string;
  deskripsi: string;
  badge: string;
  urutan: number;
  status: string;
}

const EMPTY_FORM: JadwalRecord = {
  id: "",
  tipe: "harian",
  waktu: "",
  kegiatan: "",
  deskripsi: "",
  badge: "",
  urutan: 1,
  status: "Aktif",
};

function normalizeTipe(raw: unknown): JadwalRecord["tipe"] {
  const t = String(raw || "harian").trim().toLowerCase();
  if (t === "mingguan") return "mingguan";
  if (t === "bulanan") return "bulanan";
  if (t === "tahunan") return "tahunan";
  return "harian";
}

function getTipeBadgeClass(tipe: JadwalRecord["tipe"]): string {
  switch (tipe) {
    case "mingguan":
      return "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800";
    case "bulanan":
      return "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";
    case "tahunan":
      return "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800";
    default:
      return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
  }
}

function getWaktuBadgeClass(tipe: JadwalRecord["tipe"]): string {
  switch (tipe) {
    case "mingguan":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300";
    case "bulanan":
      return "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300";
    case "tahunan":
      return "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300";
    default:
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300";
  }
}

export default function JadwalKegiatanPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<JadwalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tipeFilter, setTipeFilter] = useState<
    "ALL" | "harian" | "mingguan" | "bulanan" | "tahunan"
  >("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JadwalRecord>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("jadwal_kegiatan")
        .select("*")
        .order("urutan", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((j, idx) => ({
            id: String(j.id || j.id_jadwal || `JDW-${idx}`),
            tipe: normalizeTipe(j.tipe),
            waktu: String(j.waktu || ""),
            kegiatan: String(j.kegiatan || j.nama || ""),
            deskripsi: String(j.deskripsi || ""),
            badge: String(j.badge || ""),
            urutan: Number(j.urutan) || idx + 1,
            status: String(j.status || "Aktif"),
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
    const total = items.length;
    const harian = items.filter((i) => i.tipe === "harian").length;
    const mingguan = items.filter((i) => i.tipe === "mingguan").length;
    const bulanan = items.filter((i) => i.tipe === "bulanan").length;
    const tahunan = items.filter((i) => i.tipe === "tahunan").length;
    const periodik = bulanan + tahunan;
    return { total, harian, mingguan, bulanan, tahunan, periodik };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tipeOrder: Record<JadwalRecord["tipe"], number> = {
      harian: 1,
      mingguan: 2,
      bulanan: 3,
      tahunan: 4,
    };

    return items
      .filter((i) => {
        if (tipeFilter !== "ALL" && i.tipe !== tipeFilter) return false;
        if (q) {
          return (
            i.kegiatan.toLowerCase().includes(q) ||
            i.waktu.toLowerCase().includes(q) ||
            i.deskripsi.toLowerCase().includes(q) ||
            i.badge.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (tipeOrder[a.tipe] !== tipeOrder[b.tipe]) {
          return tipeOrder[a.tipe] - tipeOrder[b.tipe];
        }
        return a.urutan - b.urutan;
      });
  }, [items, search, tipeFilter]);

  function openCreateModal() {
    const targetTipe: JadwalRecord["tipe"] =
      tipeFilter === "ALL" ? "harian" : tipeFilter;
    const countSameTipe = items.filter((i) => i.tipe === targetTipe).length;
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      id: `JDW_${Date.now()}`,
      tipe: targetTipe,
      urutan: countSameTipe + 1,
    });
    setModalOpen(true);
  }

  function openEditModal(item: JadwalRecord) {
    setEditingId(item.id);
    setForm({ ...item });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload = {
        id: form.id.trim() || `JDW_${Date.now()}`,
        tipe: form.tipe,
        waktu: form.waktu.trim(),
        kegiatan: form.kegiatan.trim(),
        deskripsi: form.deskripsi.trim(),
        badge: form.badge.trim(),
        urutan: Number(form.urutan) || 1,
        status: form.status,
        timestamp: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from("jadwal_kegiatan")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        showToast(`Agenda "${payload.kegiatan}" berhasil diperbarui.`, "success");
      } else {
        const { error } = await supabase.from("jadwal_kegiatan").insert(payload);
        if (error) throw error;
        showToast(
          `Agenda baru "${payload.kegiatan}" berhasil ditambahkan.`,
          "success"
        );
      }

      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan jadwal kegiatan.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: JadwalRecord) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const nextStatus =
      item.status.toLowerCase() === "aktif" ? "Nonaktif" : "Aktif";
    const { error } = await supabase
      .from("jadwal_kegiatan")
      .update({ status: nextStatus })
      .eq("id", item.id);

    if (error) {
      showToast(`Gagal mengubah status: ${error.message}`, "error");
      return;
    }
    showToast(
      `Status "${item.kegiatan}" diubah menjadi ${nextStatus}.`,
      "success"
    );
    await loadData(false);
  }

  async function handleDelete(item: JadwalRecord) {
    const ok = await confirmAction({
      title: "Hapus Agenda Kegiatan",
      message: `Hapus agenda "${item.kegiatan}" dari jadwal kegiatan santri?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("jadwal_kegiatan")
      .delete()
      .eq("id", item.id);

    if (error) {
      showToast(`Gagal menghapus agenda: ${error.message}`, "error");
      return;
    }
    showToast(`Agenda "${item.kegiatan}" telah dihapus.`, "success");
    await loadData(false);
  }

  const tabs: {
    id: "ALL" | JadwalRecord["tipe"];
    label: string;
    count: number;
  }[] = [
    { id: "ALL", label: "Semua", count: summary.total },
    { id: "harian", label: "Harian", count: summary.harian },
    { id: "mingguan", label: "Mingguan", count: summary.mingguan },
    { id: "bulanan", label: "Bulanan", count: summary.bulanan },
    { id: "tahunan", label: "Tahunan", count: summary.tahunan },
  ];

  return (
    <AdminShell title="Jadwal Kegiatan">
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
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                DASHBOARD ADMIN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Manajemen Jadwal Kegiatan Santri
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Agenda</span>
            </button>
          </div>
        </section>

        {/* 4 Gradient KPI Cards matching screenshot */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL AGENDA
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Calendar className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Agenda ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Jadwal pesantren
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Jadwal Santri
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                AGENDA HARIAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.harian}
              </span>
              <span className="text-xs font-bold text-white/90">Harian</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Rutinitas santri
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Rutinitas
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                AGENDA MINGGUAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CalendarDays className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.mingguan}
              </span>
              <span className="text-xs font-bold text-white/90">Mingguan</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Kajian &amp; siklus pekanan
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                Pekanan
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                PERIODIK &amp; KHUSUS
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CalendarRange className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.periodik}
              </span>
              <span className="text-xs font-bold text-white/90">Periodik</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Bulanan &amp; event tahunan
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-purple-700">
                Event Khusus
              </span>
            </div>
          </div>
        </section>

        {/* Tab Pills & Search Bar */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTipeFilter(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  tipeFilter === tab.id
                    ? "bg-slate-100 text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kegiatan atau waktu..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </section>

        {/* Horizontal Agenda Cards List */}
        <section className="space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-900">
              Belum ada agenda kegiatan yang sesuai dengan filter.
            </div>
          ) : (
            filtered.map((item) => {
              const isAktif = item.status.toLowerCase() === "aktif";
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-sm dark:bg-slate-900 sm:flex-row sm:items-center ${
                    isAktif
                      ? "border-slate-200/80 dark:border-slate-800"
                      : "border-slate-200/60 opacity-75 dark:border-slate-800/60"
                  }`}
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase ${getTipeBadgeClass(
                          item.tipe
                        )}`}
                      >
                        {item.tipe}
                      </span>
                      {item.waktu && (
                        <span
                          className={`rounded-md px-2.5 py-0.5 text-xs font-extrabold ${getWaktuBadgeClass(
                            item.tipe
                          )}`}
                        >
                          {item.waktu}
                        </span>
                      )}
                      {item.badge && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.badge}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-400">
                        Urutan: {item.urutan}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {item.kegiatan}
                      </h3>
                      {item.deskripsi && (
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {item.deskripsi}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleStatus(item)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        isAktif
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isAktif ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      <span>{isAktif ? "Aktif" : "Nonaktif"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>

      {/* Modal Tambah / Edit Agenda */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId
                  ? "Edit Agenda Kegiatan"
                  : "Tambah Agenda Kegiatan"}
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
              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Nama Kegiatan *
                </label>
                <input
                  type="text"
                  required
                  value={form.kegiatan}
                  onChange={(e) =>
                    setForm({ ...form, kegiatan: e.target.value })
                  }
                  placeholder="Contoh: Bangun Pagi & Qiyamul Lail"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tipe Jadwal
                  </label>
                  <select
                    value={form.tipe}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tipe: e.target.value as JadwalRecord["tipe"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="harian">Harian</option>
                    <option value="mingguan">Mingguan</option>
                    <option value="bulanan">Bulanan</option>
                    <option value="tahunan">Tahunan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Waktu / Pelaksanaan *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.waktu}
                    onChange={(e) =>
                      setForm({ ...form, waktu: e.target.value })
                    }
                    placeholder="03.30 - 04.30 WIB / Senin & Kamis"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Label / Badge
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) =>
                      setForm({ ...form, badge: e.target.value })
                    }
                    placeholder="24 Jam / Sunnah"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Urutan
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.urutan}
                    onChange={(e) =>
                      setForm({ ...form, urutan: Number(e.target.value) })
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
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Deskripsi Kegiatan
                </label>
                <textarea
                  rows={2}
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm({ ...form, deskripsi: e.target.value })
                  }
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
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Agenda"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
