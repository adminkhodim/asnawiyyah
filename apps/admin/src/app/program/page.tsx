"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  GraduationCap,
  List,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

interface ProgramRecord {
  id: string;
  name: string;
  badge: string;
  image: string;
  description: string;
  highlights: string[];
  status: "published" | "draft" | "archived";
  version: number;
  sort_order: number;
  updated_at: string;
  updated_by: string;
}

const EMPTY_FORM = {
  id: "",
  name: "",
  badge: "Anak-anak",
  image: "",
  description: "",
  highlightsText: "",
  status: "draft" as "published" | "draft" | "archived",
  version: 1,
  sort_order: 1,
};

function parseHighlights(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      return raw
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function formatUpdatedAt(value: string): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const datePart = d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timePart = d
    .toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(":", ".");
  return `${datePart}, ${timePart}`;
}

function resolveImageUrl(img: string): string {
  if (!img) return "";
  if (img.startsWith("http://") || img.startsWith("https://")) return img;
  if (img.startsWith("/")) return `https://asnawiyyah.or.id${img}`;
  return `https://asnawiyyah.or.id/${img}`;
}

export default function ProgramPendidikanPage() {
  const { user } = useAuth();
  const { showToast, confirmAction } = useUiFeedback();

  const [items, setItems] = useState<ProgramRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [previewItem, setPreviewItem] = useState<ProgramRecord | null>(null);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("programs")
        .select("*")
        .order("sort_order", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((p, idx) => {
            const rawStatus = String(p.status || "published").toLowerCase();
            const status: "published" | "draft" | "archived" =
              rawStatus === "archived"
                ? "archived"
                : rawStatus === "draft"
                ? "draft"
                : "published";

            return {
              id: String(p.id || `program-${idx + 1}`),
              name: String(
                p.name || p.title || p.nama || `Program ${idx + 1}`
              ),
              badge: String(p.badge || p.kategori || p.target_age || "-"),
              image: String(p.image || p.gambar_url || ""),
              description: String(p.description || p.deskripsi || ""),
              highlights: parseHighlights(p.highlights_json ?? p.highlights),
              status,
              version: Number(p.version) || 1,
              sort_order: Number(p.sort_order) || idx + 1,
              updated_at: String(p.updated_at || p.created_at || ""),
              updated_by: String(p.updated_by || p.author || ""),
            };
          })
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
    const published = items.filter((i) => i.status === "published").length;
    const draft = items.filter((i) => i.status === "draft").length;
    const archived = items.filter((i) => i.status === "archived").length;
    return { total, published, draft, archived };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.badge.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sort_order: items.length + 1,
    });
    setModalOpen(true);
  }

  function openEditModal(item: ProgramRecord) {
    setEditingId(item.id);
    setForm({
      id: item.id,
      name: item.name,
      badge: item.badge === "-" ? "" : item.badge,
      image: item.image,
      description: item.description,
      highlightsText: item.highlights.join("\n"),
      status: item.status,
      version: item.version,
      sort_order: item.sort_order,
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const slugId =
        form.id.trim() ||
        form.name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, "")
          .trim()
          .replace(/\s+/g, "-");

      const highlights = form.highlightsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const nextVersion = editingId ? Number(form.version) + 1 : 1;
      const payload = {
        id: slugId,
        name: form.name.trim(),
        badge: form.badge.trim() || null,
        image: form.image.trim() || null,
        description: form.description.trim() || null,
        highlights_json: JSON.stringify(highlights),
        status: form.status,
        version: nextVersion,
        sort_order: Number(form.sort_order) || 1,
        updated_at: new Date().toISOString(),
        updated_by: user?.email || "admin",
      };

      if (editingId) {
        const { error } = await supabase
          .from("programs")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        showToast(
          `Program "${payload.name}" diperbarui (v${nextVersion}).`,
          "success"
        );
      } else {
        const { error } = await supabase.from("programs").insert(payload);
        if (error) throw error;
        showToast(`Program baru "${payload.name}" berhasil ditambahkan.`, "success");
      }

      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan program pendidikan.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateLifecycleStatus(
    item: ProgramRecord,
    nextStatus: "published" | "draft" | "archived",
    label: string
  ) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const patch: Record<string, unknown> = {
      status: nextStatus,
      updated_at: new Date().toISOString(),
      updated_by: user?.email || item.updated_by || "admin",
    };
    if (nextStatus === "published") {
      patch.published_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("programs")
      .update(patch)
      .eq("id", item.id);

    if (error) {
      showToast(`Gagal mengubah status: ${error.message}`, "error");
      return;
    }
    showToast(`Program "${item.name}" berhasil ${label}.`, "success");
    await loadData(false);
  }

  async function handleArchive(item: ProgramRecord) {
    const ok = await confirmAction({
      title: "Arsipkan Program",
      message: `Arsipkan program "${item.name}"? Program tidak akan tampil di website publik.`,
      confirmText: "Arsipkan",
      danger: true,
    });
    if (!ok) return;
    await updateLifecycleStatus(item, "archived", "diarsipkan");
  }

  async function handleDelete(item: ProgramRecord) {
    const ok = await confirmAction({
      title: "Hapus Permanen Program",
      message: `Hapus permanen program "${item.name}" (ID: ${item.id})? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: "Hapus Permanen",
      danger: true,
    });
    if (!ok) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("programs")
      .delete()
      .eq("id", item.id);

    if (error) {
      showToast(`Gagal menghapus program: ${error.message}`, "error");
      return;
    }
    showToast(`Program "${item.name}" telah dihapus permanen.`, "success");
    setPreviewItem(null);
    await loadData(false);
  }

  return (
    <AdminShell title="Manajemen Program">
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
                Manajemen Program Pesantren (CMS)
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
              <span>Tambah Program</span>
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

        {/* 4 Gradient KPI Cards matching legacy screenshot */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL PROGRAM
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <GraduationCap className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.total}
              </span>
              <span className="text-xs font-bold text-white/90">Program ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/85">
                Katalog kurikulum &amp; opsi
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Katalog CMS
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                PUBLISHED
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.published}
              </span>
              <span className="text-xs font-bold text-white/90">Aktif</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/85">
                Tayang di portal website
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Tayang
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                DRAFT
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <FileText className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.draft}
              </span>
              <span className="text-xs font-bold text-white/90">Konsep</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/85">
                Menunggu publikasi
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                Draft
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                ARCHIVED
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Archive className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.archived}
              </span>
              <span className="text-xs font-bold text-white/90">Arsip</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/85">
                Riwayat program nonaktif
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-purple-700">
                Diarsipkan
              </span>
            </div>
          </div>
        </section>

        {/* Search & Status Dropdown */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari berdasarkan Nama atau ID Program..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </section>

        {/* Table: DAFTAR PROGRAM PESANTREN */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <List className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                DAFTAR PROGRAM PESANTREN
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {filtered.length} Program
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Program</th>
                  <th className="px-3 py-3">Kategori</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Versi</th>
                  <th className="px-3 py-3">Terakhir Diperbarui</th>
                  <th className="px-5 py-3 text-right">Aksi &amp; Lifecycle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat daftar program pesantren...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Belum ada program pesantren yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const imgSrc = resolveImageUrl(p.image);
                    return (
                      <tr
                        key={p.id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                              {imgSrc ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={imgSrc}
                                  alt={p.name}
                                  className="h-full w-full object-cover" referrerPolicy="no-referrer"
                                />
                              ) : (
                                <GraduationCap className="h-5 w-5 text-slate-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">
                                {p.name}
                              </p>
                              <p className="font-mono text-[10px] text-slate-400">
                                ID: {p.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                          {p.badge || "-"}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                              p.status === "published"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : p.status === "draft"
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          v{p.version}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <p className="font-medium text-slate-700 dark:text-slate-200">
                            {formatUpdatedAt(p.updated_at)}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Oleh: {p.updated_by || "Sistem"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewItem(p)}
                              title="Pratinjau Program"
                              aria-label={`Pratinjau ${p.name}`}
                              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {p.status === "published" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateLifecycleStatus(
                                    p,
                                    "draft",
                                    "diturunkan ke draft"
                                  )
                                }
                                className="rounded-xl border border-yellow-200 bg-yellow-50 px-2.5 py-1.5 text-[11px] font-bold text-yellow-800 transition hover:bg-yellow-100 dark:border-yellow-900/60 dark:bg-yellow-950/40 dark:text-yellow-300"
                              >
                                Unpublish
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateLifecycleStatus(
                                    p,
                                    "published",
                                    "dipublikasikan"
                                  )
                                }
                                className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                              >
                                Publish
                              </button>
                            )}
                            {p.status !== "archived" ? (
                              <button
                                type="button"
                                onClick={() => void handleArchive(p)}
                                className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                              >
                                Arsipkan
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateLifecycleStatus(
                                    p,
                                    "draft",
                                    "dipulihkan ke draft"
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Pulihkan</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Preview Program */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {previewItem.image && (
              <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveImageUrl(previewItem.image)}
                  alt={previewItem.name}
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
            <div className="space-y-4 p-6 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {previewItem.badge}
                  </span>
                  <h3 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">
                    {previewItem.name}
                  </h3>
                  <p className="font-mono text-[10px] text-slate-400">
                    ID: {previewItem.id} &bull; v{previewItem.version} &bull;{" "}
                    {previewItem.status}
                  </p>
                </div>
                {!previewItem.image && (
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                {previewItem.description || "Belum ada deskripsi program."}
              </p>

              {previewItem.highlights.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                    Keunggulan Program
                  </p>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-200">
                    {previewItem.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => void handleDelete(previewItem)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Permanen</span>
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewItem;
                      setPreviewItem(null);
                      openEditModal(target);
                    }}
                    className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-white hover:bg-amber-600"
                  >
                    Edit Program
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Program */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId
                  ? `Edit Program (v${form.version})`
                  : "Tambah Program Pesantren"}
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
                    Nama Program *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Pesantren Tahfidz Anak"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    ID Program / Slug
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingId)}
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    placeholder="otomatis-dari-nama"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-emerald-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) =>
                      setForm({ ...form, badge: e.target.value })
                    }
                    placeholder="Anak-anak"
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
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm({ ...form, sort_order: Number(e.target.value) })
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
                      setForm({
                        ...form,
                        status: e.target.value as
                          | "published"
                          | "draft"
                          | "archived",
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  URL Gambar / Thumbnail
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="assets/img/program.jpg atau https://..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Deskripsi Program
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Keunggulan / Highlights (1 baris per poin)
                </label>
                <textarea
                  rows={3}
                  value={form.highlightsText}
                  onChange={(e) =>
                    setForm({ ...form, highlightsText: e.target.value })
                  }
                  placeholder={"Target hafalan 30 Juz\nBimbingan tajwid intensif"}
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
                  className="rounded-xl bg-emerald-700 px-5 py-2 font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Program"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
