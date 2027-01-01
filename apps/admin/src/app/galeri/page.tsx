"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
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

function normalizeMediaUrl(url: string): string {
  if (!url) return "";
  if (
    url.includes("drive.google.com") ||
    url.includes("googleusercontent.com") ||
    url.includes("docs.google.com")
  ) {
    const match = url.match(/(?:id=|d\/|open\?id=)([a-zA-Z0-9_-]{25,})/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
  }
  return url;
}

interface GaleriRecord {
  id_galeri: string;
  judul: string;
  kategori: string;
  keterangan: string;
  gambar_url: string;
  status: string;
}

const EMPTY_FORM: GaleriRecord = {
  id_galeri: "",
  judul: "",
  kategori: "Kegiatan Santri",
  keterangan: "",
  gambar_url: "",
  status: "Aktif",
};

export default function GaleriAdminPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<GaleriRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [kategoriFilter, setKategoriFilter] = useState("ALL");
  const [lightboxItem, setLightboxItem] = useState<GaleriRecord | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GaleriRecord>(EMPTY_FORM);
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
        .from("galeri")
        .select("*")
        .order("timestamp", { ascending: false });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((g, idx) => ({
            id_galeri: String(g.id_galeri || g.id || `GLR-${idx}`),
            judul: String(g.judul || "Foto Galeri"),
            kategori: String(g.kategori || "Kegiatan Santri"),
            keterangan: String(g.keterangan || ""),
            gambar_url: String(g.gambar_url || ""),
            status: String(g.status || "Aktif"),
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
    return { total, aktif, nonaktif: total - aktif };
  }, [items]);

  const kategoriList = useMemo(
    () =>
      Array.from(new Set(items.map((i) => i.kategori).filter(Boolean))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((g) => {
      if (
        statusFilter !== "ALL" &&
        g.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (kategoriFilter !== "ALL" && g.kategori !== kategoriFilter) {
        return false;
      }
      if (q) {
        return (
          g.judul.toLowerCase().includes(q) ||
          g.kategori.toLowerCase().includes(q) ||
          g.keterangan.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter, kategoriFilter]);

  function openCreateModal() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, id_galeri: `GLR_${Date.now()}` });
    setModalOpen(true);
  }

  function openEditModal(item: GaleriRecord) {
    setEditingId(item.id_galeri);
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
        id_galeri: form.id_galeri.trim(),
        judul: form.judul.trim(),
        kategori: form.kategori.trim(),
        keterangan: form.keterangan.trim() || null,
        gambar_url: normalizeMediaUrl(form.gambar_url.trim()),
        status: form.status,
        timestamp: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from("galeri")
          .update(payload)
          .eq("id_galeri", editingId);
        if (error) throw error;
        showToast(`Foto "${payload.judul}" berhasil diperbarui.`, "success");
      } else {
        const { error } = await supabase.from("galeri").insert(payload);
        if (error) throw error;
        showToast(`Foto "${payload.judul}" berhasil ditambahkan.`, "success");
      }
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan foto galeri.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: GaleriRecord) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const next = item.status.toLowerCase() === "aktif" ? "Nonaktif" : "Aktif";
    const { error } = await supabase
      .from("galeri")
      .update({ status: next })
      .eq("id_galeri", item.id_galeri);
    if (!error) {
      showToast(`Status "${item.judul}" diubah menjadi ${next}.`, "success");
      await loadData(false);
    }
  }

  async function handleDelete(item: GaleriRecord) {
    const ok = await confirmAction({
      title: "Hapus Foto Galeri",
      message: `Hapus foto "${item.judul}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("galeri")
      .delete()
      .eq("id_galeri", item.id_galeri);
    if (!error) {
      showToast(`Foto "${item.judul}" dihapus.`, "success");
      await loadData(false);
    }
  }

  return (
    <AdminShell title="Galeri Foto">
      <div className="mx-auto max-w-7xl space-y-5">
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
                PUBLIKASI &amp; INFORMASI
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Galeri Dokumentasi Pesantren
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
              <span>Tambah Foto</span>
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

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL FOTO
              </span>
              <Layers className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.total}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Dokumentasi</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                FOTO AKTIF
              </span>
              <CheckCircle2 className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.aktif}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Tampil di galeri</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                KATEGORI
              </span>
              <ImageIcon className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : kategoriList.length}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Album aktif</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                NONAKTIF / DRAFT
              </span>
              <PauseCircle className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.nonaktif}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Diarsipkan</p>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul foto atau kategori..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Semua Kategori</option>
              {kategoriList.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            {(["ALL", "Aktif", "Nonaktif"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3.5 py-1.5 font-bold transition ${
                  statusFilter === st
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "ALL" ? "Semua" : st}
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading ? (
            <p className="col-span-full py-10 text-center text-xs text-slate-400">
              Memuat galeri foto...
            </p>
          ) : filtered.length === 0 ? (
            <p className="col-span-full py-10 text-center text-xs text-slate-400">
              Belum ada foto galeri yang sesuai.
            </p>
          ) : (
            filtered.map((g) => (
              <div
                key={g.id_galeri}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(g)}
                  className="relative block aspect-[4/3] w-full bg-slate-100 text-left dark:bg-slate-800"
                >
                  {g.gambar_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={normalizeMediaUrl(g.gambar_url)}
                      alt={g.judul}
                      className="h-full w-full object-cover transition hover:scale-105" referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                  <span className="absolute top-2.5 left-2.5 rounded-lg bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                    {g.kategori}
                  </span>
                </button>
                <div className="p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 font-extrabold text-slate-900 dark:text-white">
                      {g.judul}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void toggleStatus(g)}
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                        g.status.toLowerCase() === "aktif"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {g.status}
                    </button>
                  </div>
                  {g.keterangan && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                      {g.keterangan}
                    </p>
                  )}
                  <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => openEditModal(g)}
                      className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                      aria-label="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(g)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      aria-label="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative max-h-[70vh] bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={normalizeMediaUrl(lightboxItem.gambar_url)}
                alt={lightboxItem.judul}
                className="mx-auto max-h-[70vh] w-full object-contain" referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="absolute top-3 right-3 rounded-full bg-slate-950/60 p-2 text-white hover:bg-slate-950/90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {lightboxItem.kategori}
                  </span>
                  <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                    {lightboxItem.judul}
                  </h3>
                  {lightboxItem.keterangan && (
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                      {lightboxItem.keterangan}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = lightboxItem;
                      setLightboxItem(null);
                      openEditModal(target);
                    }}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 font-bold text-amber-700 hover:bg-amber-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = lightboxItem;
                      setLightboxItem(null);
                      void handleDelete(target);
                    }}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-bold text-rose-600 hover:bg-rose-100"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Foto Galeri" : "Tambah Foto Galeri"}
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
                  Judul Foto
                </label>
                <input
                  type="text"
                  required
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Kategori
                  </label>
                  <input
                    type="text"
                    list="galeri-kategori-options"
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <datalist id="galeri-kategori-options">
                <option value="Kegiatan Santri" />
                <option value="Tahfidz" />
                <option value="Fasilitas" />
                <option value="Wisuda" />
                <option value="Kajian" />
              </datalist>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  URL Gambar
                </label>
                <input
                  type="url"
                  required
                  value={form.gambar_url}
                  onChange={(e) =>
                    setForm({ ...form, gambar_url: e.target.value })
                  }
                  placeholder="https://... atau link Google Drive"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                />
                {form.gambar_url.trim() && (
                  <div className="mt-2 aspect-[4/3] max-h-40 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={normalizeMediaUrl(form.gambar_url.trim())}
                      alt="Pratinjau foto"
                      className="h-full w-full object-cover" referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Keterangan
                </label>
                <textarea
                  rows={2}
                  value={form.keterangan}
                  onChange={(e) =>
                    setForm({ ...form, keterangan: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700"
                >
                  {saving ? "Menyimpan..." : "Simpan Foto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
