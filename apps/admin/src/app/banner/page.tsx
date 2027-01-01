"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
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

interface BannerRecord {
  id_banner: string;
  nama_banner: string;
  gambar_url: string;
  tipe_aksi: string;
  target_aksi: string;
  urutan: number;
  status: string;
}

const EMPTY_FORM: BannerRecord = {
  id_banner: "",
  nama_banner: "",
  gambar_url: "",
  tipe_aksi: "link",
  target_aksi: "",
  urutan: 1,
  status: "Aktif",
};

export default function BannerAdminPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<BannerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BannerRecord>(EMPTY_FORM);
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
        .from("banner")
        .select("*")
        .order("urutan", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((b, idx) => ({
            id_banner: String(b.id_banner || b.id || `BNR-${idx}`),
            nama_banner: String(b.nama_banner || "Banner"),
            gambar_url: String(b.gambar_url || ""),
            tipe_aksi: String(b.tipe_aksi || "link"),
            target_aksi: String(b.target_aksi || ""),
            urutan: Number(b.urutan) || idx + 1,
            status: String(b.status || "Aktif"),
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
    const interactive = items.filter(
      (i) => i.target_aksi && i.target_aksi.trim() !== ""
    ).length;
    return { total, aktif, nonaktif: total - aktif, interactive };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((b) => {
      if (
        statusFilter !== "ALL" &&
        b.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        return (
          b.nama_banner.toLowerCase().includes(q) ||
          b.target_aksi.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter]);

  async function moveOrder(item: BannerRecord, delta: number) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const nextOrder = Math.max(1, item.urutan + delta);
    const { error } = await supabase
      .from("banner")
      .update({ urutan: nextOrder })
      .eq("id_banner", item.id_banner);
    if (!error) {
      showToast(`Urutan banner "${item.nama_banner}" diubah ke #${nextOrder}.`, "success");
      await loadData(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      id_banner: `BNR-${Date.now()}`,
      urutan: items.length + 1,
    });
    setModalOpen(true);
  }

  function openEditModal(item: BannerRecord) {
    setEditingId(item.id_banner);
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
        id_banner: form.id_banner.trim(),
        nama_banner: form.nama_banner.trim(),
        gambar_url: normalizeMediaUrl(form.gambar_url.trim()),
        tipe_aksi: form.tipe_aksi,
        target_aksi: form.target_aksi.trim(),
        urutan: Number(form.urutan) || 1,
        status: form.status,
      };

      if (editingId) {
        const { error } = await supabase
          .from("banner")
          .update(payload)
          .eq("id_banner", editingId);
        if (error) throw error;
        showToast(`Banner "${payload.nama_banner}" berhasil diperbarui.`, "success");
      } else {
        const { error } = await supabase.from("banner").insert(payload);
        if (error) throw error;
        showToast(`Banner baru "${payload.nama_banner}" berhasil ditambahkan.`, "success");
      }
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan banner.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: BannerRecord) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const next = item.status.toLowerCase() === "aktif" ? "Nonaktif" : "Aktif";
    const { error } = await supabase
      .from("banner")
      .update({ status: next })
      .eq("id_banner", item.id_banner);
    if (!error) {
      showToast(`Status banner "${item.nama_banner}" diubah menjadi ${next}.`, "success");
      await loadData(false);
    }
  }

  async function handleDelete(item: BannerRecord) {
    const ok = await confirmAction({
      title: "Hapus Banner",
      message: `Hapus banner "${item.nama_banner}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("banner")
      .delete()
      .eq("id_banner", item.id_banner);
    if (!error) {
      showToast(`Banner "${item.nama_banner}" dihapus.`, "success");
      await loadData(false);
    }
  }

  return (
    <AdminShell title="Banner Slider">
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
                Banner Slider Portal Publik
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
              <span>Tambah Banner</span>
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
                TOTAL BANNER
              </span>
              <ImageIcon className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.total}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Slide terdaftar</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                BANNER AKTIF
              </span>
              <CheckCircle2 className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.aktif}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Tampil di halaman utama
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                DRAFT / NONAKTIF
              </span>
              <PauseCircle className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.nonaktif}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Disembunyikan</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                INTERAKTIF
              </span>
              <ExternalLink className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.interactive}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Memiliki tautan aksi</p>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama banner atau target URL..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "ALL" ? "Semua" : st}
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <p className="col-span-full py-10 text-center text-xs text-slate-400">
              Memuat banner slider...
            </p>
          ) : filtered.length === 0 ? (
            <p className="col-span-full py-10 text-center text-xs text-slate-400">
              Belum ada banner slider yang sesuai.
            </p>
          ) : (
            filtered.map((b) => (
              <div
                key={b.id_banner}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative aspect-[16/7] bg-slate-100 dark:bg-slate-800">
                  {b.gambar_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={b.gambar_url}
                      alt={b.nama_banner}
                      className="h-full w-full object-cover" referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                  <span className="absolute top-2.5 left-2.5 rounded-lg bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                    #{b.urutan}
                  </span>
                </div>
                <div className="p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-extrabold text-slate-900 dark:text-white">
                      {b.nama_banner}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void toggleStatus(b)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        b.status.toLowerCase() === "aktif"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {b.status}
                    </button>
                  </div>
                  {b.target_aksi && (
                    <a
                      href={b.target_aksi}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 truncate text-[11px] text-sky-600 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{b.target_aksi}</span>
                    </a>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void moveOrder(b, -1)}
                        className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 dark:border-slate-700"
                        title="Naikkan Urutan"
                        aria-label="Naikkan Urutan"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void moveOrder(b, 1)}
                        className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 dark:border-slate-700"
                        title="Turunkan Urutan"
                        aria-label="Turunkan Urutan"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                        aria-label="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(b)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        aria-label="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Banner" : "Tambah Banner Baru"}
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
                  Nama Banner
                </label>
                <input
                  type="text"
                  required
                  value={form.nama_banner}
                  onChange={(e) =>
                    setForm({ ...form, nama_banner: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  URL Gambar Banner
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
                  <div className="mt-2 aspect-[16/7] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={normalizeMediaUrl(form.gambar_url.trim())}
                      alt="Pratinjau banner"
                      className="h-full w-full object-cover" referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Tipe Aksi
                  </label>
                  <select
                    value={form.tipe_aksi}
                    onChange={(e) =>
                      setForm({ ...form, tipe_aksi: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="link">Link URL</option>
                    <option value="tab">Tab Internal</option>
                    <option value="none">Tanpa Aksi</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Urutan
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.urutan}
                    onChange={(e) =>
                      setForm({ ...form, urutan: Number(e.target.value) })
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
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Target URL (Opsional)
                </label>
                <input
                  type="text"
                  value={form.target_aksi}
                  onChange={(e) =>
                    setForm({ ...form, target_aksi: e.target.value })
                  }
                  placeholder="https://... atau /ppdb"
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
                  {saving ? "Menyimpan..." : "Simpan Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
