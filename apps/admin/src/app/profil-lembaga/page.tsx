"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Camera,
  ExternalLink,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Target,
  Trash2,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface PengurusMember {
  id: string;
  nama: string;
  jabatan: string;
  foto_url: string;
  keterangan?: string;
}

interface VisiMisiData {
  visi: string;
  misi: string;
  tujuan: string;
}

type ActiveTab = "sejarah" | "visimisi" | "pengurus";

function normalizePhotoUrl(url: string): string {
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

function parsePengurusList(raw: unknown): PengurusMember[] {
  if (!raw) return [];
  let arr: unknown[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      return [];
    }
  }
  return arr.map((item, idx) => {
    const rec = (item && typeof item === "object" ? item : {}) as Record<
      string,
      unknown
    >;
    return {
      id: String(rec.id || `PGR-${idx + 1}`),
      nama: String(rec.nama || rec.name || "Pengurus"),
      jabatan: String(rec.jabatan || rec.role || "Pengurus"),
      foto_url: String(rec.foto_url || rec.foto || rec.photo || rec.image || ""),
      keterangan: rec.keterangan ? String(rec.keterangan) : "",
    };
  });
}

function parseVisiMisi(raw: unknown): VisiMisiData {
  if (!raw) return { visi: "", misi: "", tujuan: "" };
  if (typeof raw === "object" && raw !== null) {
    const obj = raw as Record<string, unknown>;
    return {
      visi: String(obj.visi || ""),
      misi: Array.isArray(obj.misi)
        ? obj.misi.join("\n")
        : String(obj.misi || ""),
      tujuan: Array.isArray(obj.tujuan)
        ? obj.tujuan.join("\n")
        : String(obj.tujuan || ""),
    };
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return {
        visi: String(parsed.visi || ""),
        misi: Array.isArray(parsed.misi)
          ? parsed.misi.join("\n")
          : String(parsed.misi || ""),
        tujuan: Array.isArray(parsed.tujuan)
          ? parsed.tujuan.join("\n")
          : String(parsed.tujuan || ""),
      };
    } catch {
      return { visi: raw, misi: "", tujuan: "" };
    }
  }
  return { visi: "", misi: "", tujuan: "" };
}

export default function ProfilKepengurusanPage() {
  const { showToast } = useUiFeedback();
  const [activeTab, setActiveTab] = useState<ActiveTab>("sejarah");
  const [sejarah, setSejarah] = useState("");
  const [visiMisi, setVisiMisi] = useState<VisiMisiData>({
    visi: "",
    misi: "",
    tujuan: "",
  });
  const [pengurus, setPengurus] = useState<PengurusMember[]>([]);
  const [loading, setLoading] = useState(true);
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
        .from("pengaturan")
        .select("key, value");

      if (!error && Array.isArray(data)) {
        const map: Record<string, unknown> = {};
        for (const row of data) {
          if (row.key) map[String(row.key)] = row.value;
        }
        setSejarah(
          typeof map.sejarah === "string"
            ? map.sejarah
            : String(map.sejarah_singkat || "")
        );
        setVisiMisi(parseVisiMisi(map.visi_misi));
        setPengurus(parsePengurusList(map.struktur_kepengurusan));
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

  const stats = useMemo(() => {
    const totalPengurus = pengurus.length;
    const fotoCount = pengurus.filter((p) => p.foto_url.trim() !== "").length;
    const trimmed = sejarah.trim();
    const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
    const paragraphCount = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length
      : 0;
    const charCount = sejarah.length;
    const misiCount = visiMisi.misi
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean).length;
    const tujuanCount = visiMisi.tujuan
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean).length;
    const poinCount = (visiMisi.visi.trim() ? 1 : 0) + misiCount + tujuanCount;
    return {
      totalPengurus,
      fotoCount,
      wordCount,
      paragraphCount,
      charCount,
      poinCount,
      hasVisiMisi: poinCount > 0,
    };
  }, [pengurus, sejarah, visiMisi]);

  async function handleSave() {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const rows = [
        { key: "sejarah", value: sejarah, updated_at: now },
        {
          key: "visi_misi",
          value: JSON.stringify({
            visi: visiMisi.visi.trim(),
            misi: visiMisi.misi
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            tujuan: visiMisi.tujuan
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
          }),
          updated_at: now,
        },
        {
          key: "struktur_kepengurusan",
          value: JSON.stringify(pengurus),
          updated_at: now,
        },
      ];
      const { error } = await supabase
        .from("pengaturan")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      showToast(
        "Profil, Visi Misi & Struktur Kepengurusan berhasil disimpan.",
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan profil lembaga.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function addPengurus() {
    setPengurus((prev) => [
      ...prev,
      {
        id: `PGR-${Date.now()}`,
        nama: "",
        jabatan: "",
        foto_url: "",
      },
    ]);
  }

  function updatePengurus(
    id: string,
    field: keyof PengurusMember,
    val: string
  ) {
    setPengurus((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: val } : p))
    );
  }

  function removePengurus(id: string) {
    setPengurus((prev) => prev.filter((p) => p.id !== id));
  }

  const previewParagraphs = useMemo(
    () =>
      sejarah
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [sejarah]
  );

  return (
    <AdminShell title="Profil & Kepengurusan">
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
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                DASHBOARD ADMIN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Profil &amp; Kepengurusan Pesantren
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://asnawiyyah.or.id"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
              <span>Lihat Web Publik</span>
            </a>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Menyimpan..." : "Simpan"}</span>
            </button>
          </div>
        </section>

        {/* 4 Gradient KPI Cards matching screenshot */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL PENGURUS
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : stats.totalPengurus}
              </span>
              <span className="text-xs font-bold text-white/90">Figur</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Dewan Asatidz &amp; Tim
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Pengurus
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                FOTO RESMI
              </span>
              <Camera className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : stats.fotoCount}
              </span>
              <span className="text-xs font-bold text-white/90">Terpasang</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                {stats.fotoCount} dari {stats.totalPengurus} terpasang
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-blue-700">
                Galeri Foto
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                NARASI SEJARAH
              </span>
              <BookOpen className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : stats.wordCount}
              </span>
              <span className="text-xs font-bold text-white/90">Kata</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                {stats.paragraphCount} Paragraf
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                Sejarah
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                ARAH &amp; FALSAFAH
              </span>
              <Target className="h-4 w-4 text-white/80" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : stats.hasVisiMisi ? "Aktif" : "Kosong"}
              </span>
              <span className="text-xs font-bold text-white/90">Publikasi</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                {stats.poinCount} Butir Poin
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-purple-700">
                Visi Misi
              </span>
            </div>
          </div>
        </section>

        {/* 3 Segmented Tabs */}
        <section className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab("sejarah")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              activeTab === "sejarah"
                ? "bg-emerald-700 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Sejarah Pesantren</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("visimisi")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              activeTab === "visimisi"
                ? "bg-emerald-700 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>Visi, Misi &amp; Tujuan</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pengurus")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              activeTab === "pengurus"
                ? "bg-emerald-700 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Struktur Kepengurusan</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                activeTab === "pengurus"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {stats.totalPengurus}
            </span>
          </button>
        </section>

        {/* Tab 1: Sejarah Pesantren (Split Editor + Live Preview) */}
        {activeTab === "sejarah" && (
          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-xs font-extrabold tracking-wider text-slate-800 uppercase dark:text-white">
                  SEJARAH &amp; LATAR BELAKANG PENDIRIAN
                </h2>
                <p className="text-[11px] text-slate-400">
                  Tekan tombol Enter dua kali untuk memisahkan antar-paragraf.
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {stats.wordCount} Kata | {stats.charCount} Karakter
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                    EDITOR NARASI SEJARAH
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSejarah((prev) =>
                          prev ? `${prev.trimEnd()}\n\n` : ""
                        )
                      }
                      className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 hover:bg-amber-100"
                    >
                      + Paragraf Baru
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSejarah((prev) =>
                          prev
                            .split(/\n+/)
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .join("\n\n")
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Rapikan</span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={10}
                  value={sejarah}
                  onChange={(e) => setSejarah(e.target.value)}
                  placeholder="Tuliskan sejarah berdirinya pondok pesantren, riwayat pengasuh, dan perkembangannya..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                    LIVE PREVIEW TAMPILAN PUBLIK
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Sinkron Otomatis
                  </span>
                </div>
                <div className="min-h-[235px] rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800/40">
                  <p className="mb-2 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                    Pratinjau Halaman Profil:
                  </p>
                  {previewParagraphs.length === 0 ? (
                    <p className="text-slate-400 italic">
                      Pratinjau narasi sejarah akan muncul di sini secara
                      real-time.
                    </p>
                  ) : (
                    <div className="space-y-3 text-slate-700 dark:text-slate-200">
                      {previewParagraphs.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Tab 2: Visi, Misi & Tujuan */}
        {activeTab === "visimisi" && (
          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-4 text-xs">
              <div>
                <label className="mb-1.5 block font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                  Visi Lembaga
                </label>
                <textarea
                  rows={3}
                  value={visiMisi.visi}
                  onChange={(e) =>
                    setVisiMisi((prev) => ({ ...prev, visi: e.target.value }))
                  }
                  placeholder="Tuliskan visi utama PPTQ Asnawiyyah..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                  Misi Lembaga (1 baris per poin)
                </label>
                <textarea
                  rows={5}
                  value={visiMisi.misi}
                  onChange={(e) =>
                    setVisiMisi((prev) => ({ ...prev, misi: e.target.value }))
                  }
                  placeholder={"Menyelenggarakan pendidikan tahfidz Al-Qur'an\nMembentuk akhlak karimah santri"}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                  Tujuan (Opsional, 1 baris per poin)
                </label>
                <textarea
                  rows={4}
                  value={visiMisi.tujuan}
                  onChange={(e) =>
                    setVisiMisi((prev) => ({ ...prev, tujuan: e.target.value }))
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          </section>
        )}

        {/* Tab 3: Struktur Kepengurusan */}
        {activeTab === "pengurus" && (
          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-xs font-extrabold tracking-wider text-slate-800 uppercase dark:text-white">
                  STRUKTUR KEPENGURUSAN ({pengurus.length} FIGUR)
                </h2>
                <p className="text-[11px] text-slate-400">
                  Jangan lupa klik tombol Simpan di kanan atas setelah mengubah
                  data pengurus.
                </p>
              </div>
              <button
                type="button"
                onClick={addPengurus}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Pengurus</span>
              </button>
            </div>

            {pengurus.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                Belum ada data struktur kepengurusan.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {pengurus.map((p) => {
                  const fotoSrc = normalizePhotoUrl(p.foto_url);
                  return (
                    <div
                      key={p.id}
                      className="flex gap-3 rounded-2xl border border-slate-200 p-3.5 text-xs dark:border-slate-700"
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                        {fotoSrc ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={fotoSrc}
                            alt={p.nama}
                            className="h-full w-full object-cover" referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Users className="h-6 w-6 text-slate-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <input
                          type="text"
                          value={p.nama}
                          onChange={(e) =>
                            updatePengurus(p.id, "nama", e.target.value)
                          }
                          placeholder="Nama Lengkap"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-bold outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                        />
                        <input
                          type="text"
                          value={p.jabatan}
                          onChange={(e) =>
                            updatePengurus(p.id, "jabatan", e.target.value)
                          }
                          placeholder="Jabatan"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                        />
                        <input
                          type="text"
                          value={p.foto_url}
                          onChange={(e) =>
                            updatePengurus(p.id, "foto_url", e.target.value)
                          }
                          placeholder="URL Foto Resmi"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removePengurus(p.id)}
                        className="self-start rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        aria-label={`Hapus ${p.nama}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
