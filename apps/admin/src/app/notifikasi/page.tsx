"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface NotifikasiRecord {
  id: string;
  judul: string;
  kategori: string;
  tanggal: string;
  ringkasan: string;
  isi: string;
  gambar_url: string;
  is_popup: boolean;
  status: string;
}

const EMPTY_FORM: NotifikasiRecord = {
  id: "",
  judul: "",
  kategori: "Pengumuman",
  tanggal: "",
  ringkasan: "",
  isi: "",
  gambar_url: "",
  is_popup: false,
  status: "Aktif",
};

function normalizeMediaUrl(url: string): string {
  const trimmed = (url || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;
  if (
    trimmed.includes("drive.google.com") ||
    trimmed.includes("googleusercontent.com") ||
    trimmed.includes("docs.google.com")
  ) {
    const match = trimmed.match(/(?:id=|\/d\/|open\?id=)([a-zA-Z0-9_-]{20,})/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `https://asnawiyyah.or.id${trimmed}`;
  }
  return `https://asnawiyyah.or.id/${trimmed}`;
}

export default function NotifikasiAdminPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<NotifikasiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<"ALL" | "AKTIF" | "NONAKTIF">(
    "ALL"
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<NotifikasiRecord>(() => ({
    ...EMPTY_FORM,
    tanggal: new Date().toISOString().slice(0, 10),
  }));
  const [saving, setSaving] = useState(false);
  const [previewItem, setPreviewItem] = useState<NotifikasiRecord | null>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const formRef = useRef<HTMLFormElement | null>(null);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("notifikasi")
        .select("*")
        .order("tanggal", { ascending: false });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((n, idx) => ({
            id: String(n.id || `NTF-${idx}`),
            judul: String(n.judul || "Notifikasi"),
            kategori: String(n.kategori || "Pengumuman"),
            tanggal: String(n.tanggal || ""),
            ringkasan: String(n.ringkasan || ""),
            isi: String(n.isi || ""),
            gambar_url: String(n.gambar_url || ""),
            is_popup: Boolean(n.is_popup),
            status: String(n.status || "Aktif"),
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

  const counts = useMemo(() => {
    const total = items.length;
    const aktif = items.filter(
      (i) => i.status.toLowerCase() === "aktif"
    ).length;
    return { total, aktif, nonaktif: total - aktif };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      const isAktif = n.status.toLowerCase() === "aktif";
      if (statusTab === "AKTIF" && !isAktif) return false;
      if (statusTab === "NONAKTIF" && isAktif) return false;
      if (q) {
        return (
          n.judul.toLowerCase().includes(q) ||
          n.kategori.toLowerCase().includes(q) ||
          n.ringkasan.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusTab]);

  function resetForm() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      tanggal: new Date().toISOString().slice(0, 10),
    });
  }

  function startEdit(item: NotifikasiRecord) {
    setEditingId(item.id);
    setForm({ ...item });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleFilePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Ukuran gambar maksimal 2 MB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, gambar_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload = {
        id: editingId || `NTF_${Date.now()}`,
        judul: form.judul.trim(),
        kategori: form.kategori.trim(),
        tanggal: form.tanggal || new Date().toISOString().slice(0, 10),
        ringkasan: form.ringkasan.trim(),
        isi: form.isi.trim(),
        gambar_url: normalizeMediaUrl(form.gambar_url.trim()) || null,
        is_popup: form.is_popup,
        status: form.status,
      };

      if (editingId) {
        const { error } = await supabase
          .from("notifikasi")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        showToast(`Notifikasi "${payload.judul}" berhasil diperbarui.`, "success");
      } else {
        const { error } = await supabase.from("notifikasi").insert(payload);
        if (error) throw error;
        showToast(
          `Notifikasi "${payload.judul}" berhasil dipublikasikan.`,
          "success"
        );
      }

      resetForm();
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan notifikasi.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: NotifikasiRecord) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const isAktif = item.status.toLowerCase() === "aktif";
    const nextStatus = isAktif ? "Nonaktif" : "Aktif";
    const { error } = await supabase
      .from("notifikasi")
      .update({ status: nextStatus })
      .eq("id", item.id);
    if (error) {
      showToast(`Gagal mengubah status: ${error.message}`, "error");
      return;
    }
    showToast(`Status "${item.judul}" diubah menjadi ${nextStatus}.`, "success");
    await loadData(false);
  }

  async function handleDelete(item: NotifikasiRecord) {
    const ok = await confirmAction({
      title: "Hapus Notifikasi",
      message: `Hapus notifikasi "${item.judul}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("notifikasi")
      .delete()
      .eq("id", item.id);
    if (error) {
      showToast(`Gagal menghapus notifikasi: ${error.message}`, "error");
      return;
    }
    showToast(`Notifikasi "${item.judul}" dihapus.`, "success");
    if (editingId === item.id) resetForm();
    await loadData(false);
  }

  return (
    <AdminShell title="Notifikasi Broadcast">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Compact Header */}
        <section className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                SISTEM &amp; HAK AKSES
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Notifikasi Broadcast &amp; Pop-up Beranda
              </h1>
            </div>
          </div>
        </section>

        {/* Inline Form Card matching Screenshot 1 */}
        <form
          ref={formRef}
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          {editingId && (
            <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-amber-800">
              <span className="font-bold">
                Mode Edit: sedang mengedit &ldquo;{form.judul}&rdquo;
              </span>
              <button
                type="button"
                onClick={resetForm}
                className="font-extrabold underline hover:text-amber-900"
              >
                Batal Edit
              </button>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              JUDUL NOTIFIKASI / WARTA <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.judul}
              onChange={(e) => setForm({ ...form, judul: e.target.value })}
              placeholder="Contoh: Pengumuman Libur Hari Raya Santri 1447 H"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-rose-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                KATEGORI <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.kategori}
                onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-semibold text-slate-800 outline-none focus:border-rose-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="Pengumuman">Pengumuman</option>
                <option value="Agenda">Agenda</option>
                <option value="Info Penting">Info Penting</option>
                <option value="Libur">Libur &amp; Perpulangan</option>
                <option value="Peringatan">Peringatan</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                TANGGAL PUBLIKASI
              </label>
              <input
                type="date"
                value={form.tanggal}
                onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-rose-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              RINGKASAN / HEADLINE SINGKAT{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.ringkasan}
              onChange={(e) => setForm({ ...form, ringkasan: e.target.value })}
              placeholder="Teks singkat yang muncul pada daftar notifikasi dan pop-up..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-rose-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              GAMBAR / POSTER PENGUMUMAN (OPSIONAL)
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                value={form.gambar_url}
                onChange={(e) =>
                  setForm({ ...form, gambar_url: e.target.value })
                }
                placeholder="https://... atau path gambar"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-rose-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100">
                Pilih File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                {form.gambar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={normalizeMediaUrl(form.gambar_url)}
                    alt="Poster"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>Foto</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/50 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/20">
              <div>
                <p className="inline-flex items-center gap-1.5 font-extrabold text-rose-700 dark:text-rose-300">
                  <Bell className="h-3.5 w-3.5" />
                  <span>Jadikan Pop-up Beranda</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Otomatis muncul sebagai dialog poster saat santri/wali membuka
                  beranda.
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.is_popup}
                onChange={(e) =>
                  setForm({ ...form, is_popup: e.target.checked })
                }
                className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
              />
            </label>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
              <div>
                <p className="font-extrabold text-slate-800 dark:text-white">
                  Status Notifikasi
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Tampilkan atau sembunyikan dari feed publik.
                </p>
              </div>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              ISI LENGKAP WARTA / PENGUMUMAN{" "}
              <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={form.isi}
              onChange={(e) => setForm({ ...form, isi: e.target.value })}
              placeholder="Tuliskan isi pengumuman atau surat edaran lengkap di sini..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-rose-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPreviewItem({ ...form })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Pratinjau</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {saving
                  ? "Menyimpan..."
                  : editingId
                  ? "Simpan Perubahan"
                  : "Simpan & Publikasikan"}
              </span>
            </button>
          </div>
        </form>

        {/* List Card matching Screenshot 2 */}
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                DAFTAR NOTIFIKASI
              </h2>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-600">
                {items.length} Warta
              </span>
              <button
                type="button"
                onClick={() => void loadData(true)}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loading ? "animate-spin" : ""}`}
                />
                <span>Sinkron Cloud</span>
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul notifikasi..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusTab("ALL")}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                statusTab === "ALL"
                  ? "bg-rose-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Semua ({counts.total})
            </button>
            <button
              type="button"
              onClick={() => setStatusTab("AKTIF")}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-bold transition ${
                statusTab === "AKTIF"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-emerald-700 hover:bg-emerald-50 dark:bg-slate-800"
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              Aktif ({counts.aktif})
            </button>
            <button
              type="button"
              onClick={() => setStatusTab("NONAKTIF")}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-bold transition ${
                statusTab === "NONAKTIF"
                  ? "bg-slate-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <XCircle className="h-3 w-3" />
              Nonaktif ({counts.nonaktif})
            </button>
          </div>

          {loading ? (
            <p className="py-10 text-center text-xs text-slate-400">
              Memuat daftar notifikasi...
            </p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              Belum ada notifikasi yang sesuai.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filtered.map((n) => {
                const isAktif = n.status.toLowerCase() === "aktif";
                const imgSrc = normalizeMediaUrl(n.gambar_url);
                return (
                  <article
                    key={n.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                        {imgSrc && !failedImages.has(n.id) ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={imgSrc}
                            alt={n.judul}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => {
                                const next = new Set(prev);
                                next.add(n.id);
                                return next;
                              })
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Bell className="h-6 w-6 text-rose-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-extrabold">
                          <span className="rounded bg-rose-50 px-2 py-0.5 text-rose-600 uppercase">
                            {n.kategori}
                          </span>
                          {n.is_popup && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-2 py-0.5 text-amber-700">
                              <Star className="h-2.5 w-2.5" /> Pop-up Beranda
                            </span>
                          )}
                          <span
                            className={`rounded px-2 py-0.5 ${
                              isAktif
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {isAktif ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>

                        <h3 className="line-clamp-1 text-sm font-extrabold text-slate-900 dark:text-white">
                          {n.judul}
                        </h3>
                        <p className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {n.ringkasan || n.isi}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span>{n.tanggal || "-"}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] font-bold dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(n)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/50 px-2.5 py-1 text-rose-600 hover:bg-rose-100"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleStatus(n)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 ${
                          isAktif
                            ? "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{isAktif ? "Nonaktifkan" : "Aktifkan"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(n)}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/50 px-2.5 py-1 text-emerald-700 hover:bg-emerald-100"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(n)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/50 px-2.5 py-1 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modal Preview Pop-up Beranda */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {previewItem.gambar_url && (
              <div className="relative bg-slate-100 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={normalizeMediaUrl(previewItem.gambar_url)}
                  alt={previewItem.judul}
                  referrerPolicy="no-referrer"
                  className="max-h-72 w-full object-cover"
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
            <div className="space-y-3 p-5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-600 uppercase">
                    {previewItem.kategori || "Pengumuman"}
                  </span>
                  {previewItem.is_popup && (
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      Pop-up Beranda
                    </span>
                  )}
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
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {previewItem.judul || "(Belum ada judul)"}
              </h3>
              <p className="text-[11px] font-semibold text-slate-500">
                {previewItem.tanggal || "-"}
              </p>
              {previewItem.ringkasan && (
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  {previewItem.ringkasan}
                </p>
              )}
              <p className="whitespace-pre-line leading-relaxed text-slate-600 dark:text-slate-300">
                {previewItem.isi || "-"}
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Tutup Pratinjau
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
