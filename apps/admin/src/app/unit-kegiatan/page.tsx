"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Layers,
  PauseCircle,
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

interface UksRecord {
  id_kegiatan: string;
  nama: string;
  kategori: string;
  jadwal: string;
  deskripsi: string;
  gambar_url: string;
  urutan: number;
  status: string;
}

const EMPTY_FORM: UksRecord = {
  id_kegiatan: "",
  nama: "",
  kategori: "Ekstrakurikuler",
  jadwal: "",
  deskripsi: "",
  gambar_url: "",
  urutan: 1,
  status: "Aktif",
};

export default function UnitKegiatanPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<UksRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UksRecord>(EMPTY_FORM);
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
      const { data, error } = await supabase
        .from("unit_kegiatan")
        .select("*")
        .order("urutan", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((u, idx) => ({
            id_kegiatan: String(u.id_kegiatan || u.id || `UKS-${idx}`),
            nama: String(u.nama || u.judul || "Unit Kegiatan"),
            kategori: String(u.kategori || "Ekstrakurikuler"),
            jadwal: String(u.jadwal || "-"),
            deskripsi: String(u.deskripsi || ""),
            gambar_url: String(u.gambar_url || u.gambar || ""),
            urutan: Number(u.urutan) || idx + 1,
            status: String(u.status || "Aktif"),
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
    const aktif = items.filter(
      (i) => i.status.toLowerCase() === "aktif"
    ).length;
    const nonaktif = total - aktif;
    return { total, aktif, nonaktif };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        statusFilter !== "ALL" &&
        item.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        return (
          item.nama.toLowerCase().includes(q) ||
          item.kategori.toLowerCase().includes(q) ||
          item.jadwal.toLowerCase().includes(q) ||
          item.deskripsi.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      id_kegiatan: `UKS-${Date.now()}`,
      urutan: items.length + 1,
    });
    setModalOpen(true);
  }

  function openEditModal(item: UksRecord) {
    setEditingId(item.id_kegiatan);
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
        id_kegiatan: form.id_kegiatan.trim(),
        nama: form.nama.trim(),
        kategori: form.kategori.trim(),
        jadwal: form.jadwal.trim() || "-",
        deskripsi: form.deskripsi.trim(),
        gambar_url: form.gambar_url.trim(),
        urutan: Number(form.urutan) || 1,
        status: form.status,
      };

      if (editingId) {
        const { error } = await supabase
          .from("unit_kegiatan")
          .update(payload)
          .eq("id_kegiatan", editingId);
        if (error) throw error;
        setFeedback(`Unit kegiatan "${payload.nama}" berhasil diperbarui.`);
      } else {
        const { error } = await supabase.from("unit_kegiatan").insert(payload);
        if (error) throw error;
        setFeedback(`Unit kegiatan "${payload.nama}" berhasil ditambahkan.`);
      }

      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan data unit kegiatan.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: UksRecord) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const nextStatus =
      item.status.toLowerCase() === "aktif" ? "Nonaktif" : "Aktif";
    const { error } = await supabase
      .from("unit_kegiatan")
      .update({ status: nextStatus })
      .eq("id_kegiatan", item.id_kegiatan);

    if (error) {
      showToast(`Gagal mengubah status: ${error.message}`, "error");
      return;
    }
    const msg = `Status "${item.nama}" diubah menjadi ${nextStatus}.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  async function handleDelete(item: UksRecord) {
    const ok = await confirmAction({
      title: "Hapus Unit Kegiatan",
      message: `Hapus unit kegiatan "${item.nama}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("unit_kegiatan")
      .delete()
      .eq("id_kegiatan", item.id_kegiatan);

    if (error) {
      showToast(`Gagal menghapus unit kegiatan: ${error.message}`, "error");
      return;
    }
    const msg = `Unit kegiatan "${item.nama}" telah dihapus.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  return (
    <AdminShell title="Unit Kegiatan Santri">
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
                Unit Kegiatan Santri (UKS)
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
              <span>Tambah Unit Kegiatan</span>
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

        {/* 3 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL UNIT KEGIATAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Unit</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Bakat &amp; minat santri
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Organisasi
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                UNIT AKTIF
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
                Tampil di portal publik
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Publik
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                UNIT NONAKTIF
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <PauseCircle className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.nonaktif}
              </span>
              <span className="text-xs font-bold text-white/90">Arsip</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Disembunyikan sementara
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                Draft
              </span>
            </div>
          </div>
        </section>

        {/* Search & Status Filter */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama unit, kategori, atau jadwal..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            {(["ALL", "Aktif", "Nonaktif"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3.5 py-1.5 font-bold transition ${
                  statusFilter === st
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "ALL" ? "Semua" : st}
              </button>
            ))}
          </div>
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Urutan</th>
                  <th className="px-3 py-3">Unit Kegiatan</th>
                  <th className="px-3 py-3">Kategori</th>
                  <th className="px-3 py-3">Jadwal</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat daftar unit kegiatan santri...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Belum ada data unit kegiatan santri.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr
                      key={item.id_kegiatan}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-500">
                        #{item.urutan}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-3">
                          {item.gambar_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.gambar_url}
                              alt={item.nama}
                              className="h-10 w-10 shrink-0 rounded-xl object-cover" referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                              <Layers className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white">
                              {item.nama}
                            </p>
                            <p className="max-w-md truncate text-[11px] text-slate-400">
                              {item.deskripsi || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                          {item.kategori}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {item.jadwal}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => void toggleStatus(item)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                            item.status.toLowerCase() === "aktif"
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {item.status}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.nama}`}
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            aria-label={`Hapus ${item.nama}`}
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

      {/* Modal Tambah / Edit Unit Kegiatan */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Unit Kegiatan" : "Tambah Unit Kegiatan"}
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
                  Nama Unit Kegiatan
                </label>
                <input
                  type="text"
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Contoh: Jam'iyyah Khitobah & Muhadhoroh"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Jadwal Rutin
                  </label>
                  <input
                    type="text"
                    value={form.jadwal}
                    onChange={(e) =>
                      setForm({ ...form, jadwal: e.target.value })
                    }
                    placeholder="Contoh: Malam Jum'at, 20.00 WIB"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Urutan Tampil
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
                  URL Gambar (Opsional)
                </label>
                <input
                  type="url"
                  value={form.gambar_url}
                  onChange={(e) =>
                    setForm({ ...form, gambar_url: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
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
