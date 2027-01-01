"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Eye,
  Newspaper,
  PenTool,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

interface BeritaRecord {
  news_id: string;
  slug: string;
  judul: string;
  ringkasan: string;
  isi: string;
  kategori: string;
  status: string;
  tanggal: string;
  penulis: string;
  gambar_url: string;
  views: number;
}

const EMPTY_FORM: BeritaRecord = {
  news_id: "",
  slug: "",
  judul: "",
  ringkasan: "",
  isi: "",
  kategori: "Kegiatan",
  status: "Publish",
  tanggal: "",
  penulis: "",
  gambar_url: "",
  views: 0,
};

const PRESET_CATEGORIES = [
  "Prestasi",
  "Kegiatan",
  "Artikel",
  "Opini",
  "Bakti Sosial",
  "PPDB",
  "Kajian & Keilmuan",
];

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

function formatCompactNumber(num: number): string {
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return num.toLocaleString("id-ID");
}

function formatDateDisplay(val: string): string {
  if (!val) return "-";
  const ddmmyyyy = val.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (ddmmyyyy) {
    const d = new Date(
      Number(ddmmyyyy[3]),
      Number(ddmmyyyy[2]) - 1,
      Number(ddmmyyyy[1])
    );
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  }
  const d = new Date(val);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }
  return val;
}

export default function BeritaAdminPage() {
  const { user } = useAuth();
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<BeritaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<BeritaRecord | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BeritaRecord>(EMPTY_FORM);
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
        .from("berita")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((b, idx) => ({
            news_id: String(b.news_id || `NWS-${idx}`),
            slug: String(b.slug || ""),
            judul: String(b.judul || "Tanpa Judul"),
            ringkasan: String(b.ringkasan || ""),
            isi: String(b.isi || ""),
            kategori: String(b.kategori || "Kegiatan"),
            status: String(b.status || "Publish"),
            tanggal: String(b.tanggal || ""),
            penulis: String(b.penulis || "Admin"),
            gambar_url: String(b.gambar_url || b.foto_url || ""),
            views: Number(b.views) || 0,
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
    const totalViews = items.reduce((acc, i) => acc + i.views, 0);
    const categories = new Set(items.map((i) => i.kategori).filter(Boolean));
    const authors = new Set(
      items.map((i) => i.penulis.trim().toLowerCase()).filter(Boolean)
    );
    return {
      total,
      totalViews,
      kategoriCount: categories.size,
      penulisCount: authors.size,
    };
  }, [items]);

  const categoryPills = useMemo(() => {
    const seen = new Set<string>(PRESET_CATEGORIES);
    for (const item of items) {
      if (item.kategori) seen.add(item.kategori);
    }
    return Array.from(seen);
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((b) => {
      if (
        kategoriFilter !== "ALL" &&
        b.kategori.toLowerCase() !== kategoriFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        return (
          b.judul.toLowerCase().includes(q) ||
          b.kategori.toLowerCase().includes(q) ||
          b.penulis.toLowerCase().includes(q) ||
          b.ringkasan.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, kategoriFilter]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      news_id: `NWS_${Date.now()}`,
      tanggal: new Date().toISOString().slice(0, 10),
      penulis: user?.name || "Tim Redaksi PPTQ Asnawiyyah",
    });
    setModalOpen(true);
  }

  function openEditModal(item: BeritaRecord) {
    setEditingId(item.news_id);
    setForm({ ...item });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const autoSlug =
        form.slug.trim() ||
        form.judul
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, "")
          .trim()
          .replace(/\s+/g, "-") +
          "-" +
          Date.now();

      const payload = {
        news_id: form.news_id.trim(),
        slug: autoSlug,
        judul: form.judul.trim(),
        ringkasan: form.ringkasan.trim(),
        isi: form.isi.trim(),
        kategori: form.kategori.trim(),
        status: form.status,
        tanggal: form.tanggal,
        penulis: form.penulis.trim() || "ADMIN",
        gambar_url: normalizeMediaUrl(form.gambar_url.trim()),
      };

      if (editingId) {
        const { error } = await supabase
          .from("berita")
          .update(payload)
          .eq("news_id", editingId);
        if (error) throw error;
        showToast(`Berita "${payload.judul}" berhasil diperbarui.`, "success");
      } else {
        const { error } = await supabase.from("berita").insert(payload);
        if (error) throw error;
        showToast(
          `Berita baru "${payload.judul}" berhasil diterbitkan.`,
          "success"
        );
      }

      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan berita.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: BeritaRecord) {
    const ok = await confirmAction({
      title: "Hapus Berita",
      message: `Hapus berita "${item.judul}" secara permanen?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("berita")
      .delete()
      .eq("news_id", item.news_id);
    if (error) {
      showToast(`Gagal menghapus berita: ${error.message}`, "error");
      return;
    }
    showToast(`Berita "${item.judul}" telah dihapus.`, "success");
    await loadData(false);
  }

  return (
    <AdminShell title="Manajemen Berita">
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
              <Newspaper className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                DASHBOARD ADMIN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Manajemen Berita &amp; Publikasi
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tulis Berita Baru</span>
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
          <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL BERITA
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Newspaper className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Berita ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Katalog publikasi
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Katalog Warta
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL PEMBACA
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Eye className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : formatCompactNumber(summary.totalViews)}
              </span>
              <span className="text-xs font-bold text-white/90">Views</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Akumulasi pembaca
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Pembaca
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                KATEGORI RUBRIK
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Tag className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.kategoriCount}
              </span>
              <span className="text-xs font-bold text-white/90">Topik</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Rubrik berita aktif
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                Rubrikasi
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                REDAKSI PENULIS
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <PenTool className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.penulisCount}
              </span>
              <span className="text-xs font-bold text-white/90">Penulis</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Kontributor aktif
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-purple-700">
                Kontributor
              </span>
            </div>
          </div>
        </section>

        {/* Main Card: DAFTAR BERITA TERBIT */}
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                DAFTAR BERITA TERBIT
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {filtered.length} Berita
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul, kategori, penulis..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setKategoriFilter("ALL")}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                kategoriFilter === "ALL"
                  ? "bg-emerald-700 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Semua
            </button>
            {categoryPills.map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setKategoriFilter(kat)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  kategoriFilter.toLowerCase() === kat.toLowerCase()
                    ? "bg-emerald-700 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {kat}
              </button>
            ))}
          </div>

          {/* News Horizontal Cards */}
          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-xs text-slate-400 dark:border-slate-700">
                Belum ada berita yang cocok dengan pencarian / kategori.
              </div>
            ) : (
              filtered.map((b) => {
                const imgSrc = normalizeMediaUrl(b.gambar_url);
                return (
                  <article
                    key={b.news_id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white p-3.5 transition hover:border-emerald-200 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                        {imgSrc ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={imgSrc}
                            alt={b.judul}
                            className="h-full w-full object-cover" referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                            <Newspaper className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px]">
                          <span className="rounded-md bg-sky-50 px-2 py-0.5 font-extrabold tracking-wide text-sky-700 uppercase dark:bg-sky-950/60 dark:text-sky-300">
                            {b.kategori}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Calendar className="h-3 w-3" />
                            {formatDateDisplay(b.tanggal)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                            <Eye className="h-3 w-3" />
                            {b.views} views
                          </span>
                        </div>

                        <h3 className="line-clamp-1 text-sm font-extrabold text-slate-900 dark:text-white">
                          {b.judul}
                        </h3>
                        <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {b.ringkasan ||
                            b.isi.replace(/<[^>]+>/g, "").slice(0, 140) ||
                            "-"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Penulis:{" "}
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            {b.penulis}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end md:self-center">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(b)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Pratinjau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(b)}
                        aria-label={`Hapus ${b.judul}`}
                        className="rounded-xl bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {previewItem.gambar_url && (
              <div className="relative h-56 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={normalizeMediaUrl(previewItem.gambar_url)}
                  alt={previewItem.judul}
                  className="h-full w-full object-cover" referrerPolicy="no-referrer"
                />
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="absolute top-3 right-3 rounded-full bg-slate-950/60 p-1.5 text-white hover:bg-slate-950/80"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="space-y-3 p-6 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                    {previewItem.kategori}
                  </span>
                  <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                    {previewItem.judul}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {formatDateDisplay(previewItem.tanggal)} &bull;{" "}
                    {previewItem.penulis} &bull; {previewItem.views} views
                  </p>
                </div>
                {!previewItem.gambar_url && (
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="rounded-full bg-slate-100 p-1.5 text-slate-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {previewItem.ringkasan && (
                <p className="rounded-xl bg-slate-50 p-3 font-medium text-slate-600 italic dark:bg-slate-800/60 dark:text-slate-300">
                  {previewItem.ringkasan}
                </p>
              )}
              <div className="whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-200">
                {previewItem.isi.replace(/<[^>]+>/g, "") || "-"}
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tulis / Edit Berita */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Berita" : "Tulis Berita Baru"}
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
                  Judul Berita *
                </label>
                <input
                  type="text"
                  required
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Kategori
                  </label>
                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    {PRESET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Tanggal
                  </label>
                  <input
                    type="text"
                    value={form.tanggal}
                    onChange={(e) =>
                      setForm({ ...form, tanggal: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Penulis
                  </label>
                  <input
                    type="text"
                    value={form.penulis}
                    onChange={(e) =>
                      setForm({ ...form, penulis: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  URL Gambar Sampul
                </label>
                <input
                  type="url"
                  value={form.gambar_url}
                  onChange={(e) =>
                    setForm({ ...form, gambar_url: e.target.value })
                  }
                  placeholder="https://... atau link Google Drive"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                />
                {form.gambar_url.trim() && (
                  <div className="mt-2 h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={normalizeMediaUrl(form.gambar_url.trim())}
                      alt="Pratinjau sampul"
                      className="h-full w-full object-cover" referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Ringkasan Singkat
                </label>
                <textarea
                  rows={2}
                  value={form.ringkasan}
                  onChange={(e) =>
                    setForm({ ...form, ringkasan: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Isi Artikel (HTML / Teks)
                </label>
                <textarea
                  rows={5}
                  value={form.isi}
                  onChange={(e) => setForm({ ...form, isi: e.target.value })}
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
                  className="rounded-xl bg-emerald-700 px-5 py-2 font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Berita"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
