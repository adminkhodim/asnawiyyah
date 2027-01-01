"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSignature,
  FileText,
  Search,
} from "lucide-react";

interface CekResult {
  nama: string;
  nisn: string;
  wali: string;
  program: string;
  status: string;
  tanggalDaftar?: string;
}

const DOKUMEN_RESMI = [
  {
    name: "Brosur & Rincian Biaya PPDB 2026.pdf",
    meta: "Ukuran: 4.2 MB • Diunduh: 1,200x",
    color: "bg-red-50 text-red-600",
  },
  {
    name: "Formulir Pendaftaran Santri Baru.docx",
    meta: "Ukuran: 840 KB • Diunduh: 540x",
    color: "bg-blue-50 text-blue-600",
  },
];

export default function PpdbPage() {
  const [subTab, setSubTab] = useState<"daftar" | "cek">("daftar");

  // State Form Daftar
  const [form, setForm] = useState({
    nama: "",
    nisn: "",
    wali: "",
    whatsapp: "",
    program: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // State Cek Kelulusan
  const [searchNisn, setSearchNisn] = useState("");
  const [searching, setSearching] = useState(false);
  const [cekResult, setCekResult] = useState<CekResult | null>(null);
  const [cekError, setCekError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitMsg(null);
    setSubmitting(true);

    try {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!sbUrl || !sbKey) {
        throw new Error("Konfigurasi Supabase belum tersedia.");
      }

      const res = await fetch(`${sbUrl}/rest/v1/pendaftar_ppdb`, {
        method: "POST",
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          nama: form.nama,
          nisn: form.nisn,
          wali: form.wali,
          whatsapp: form.whatsapp,
          program: form.program,
          status: "Pending",
          tanggal_daftar: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(
          err?.message || "Gagal mengirim formulir pendaftaran."
        );
      }

      setSubmitMsg({
        type: "success",
        text: "Alhamdulillah! Berkas pendaftaran Anda berhasil disimpan.",
      });
      setForm({ nama: "", nisn: "", wali: "", whatsapp: "", program: "" });
    } catch (err) {
      setSubmitMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCekKelulusan(e: React.FormEvent) {
    e.preventDefault();
    setCekError("");
    setCekResult(null);

    const nisnClean = searchNisn.trim();
    if (nisnClean.length < 5) {
      setCekError("Masukkan 10 digit NISN yang valid!");
      return;
    }

    setSearching(true);
    try {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!sbUrl || !sbKey) {
        throw new Error("Konfigurasi Supabase belum tersedia.");
      }

      const res = await fetch(
        `${sbUrl}/rest/v1/pendaftar_ppdb?nisn=eq.${encodeURIComponent(nisnClean)}&limit=1`,
        {
          headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
        }
      );

      if (!res.ok) {
        throw new Error("Gagal memeriksa status kelulusan.");
      }
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        setCekError("Data pendaftar dengan NISN tersebut tidak ditemukan.");
      } else {
        const row = rows[0];
        setCekResult({
          nama: row.nama || "-",
          nisn: row.nisn || nisnClean,
          wali: row.wali || "-",
          program: row.program || "-",
          status: row.status || "Pending",
          tanggalDaftar: String(row.tanggal_daftar || row.created_at || "").slice(0, 10),
        });
      }
    } catch (err) {
      setCekError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Utama */}
      <div className="flex items-center justify-between rounded-3xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <span className="block text-[10px] font-bold tracking-widest text-emerald-700 uppercase">
              Layanan Pendaftaran
            </span>
            <h1 className="text-base font-extrabold text-slate-800 sm:text-lg">
              Penerimaan Santri Baru (PPDB)
            </h1>
          </div>
        </div>
      </div>

      {/* Sub-Tab Selector */}
      <div className="mx-auto flex max-w-sm rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setSubTab("daftar")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            subTab === "daftar"
              ? "bg-white text-emerald-900 shadow-xs"
              : "text-slate-500 hover:text-emerald-900"
          }`}
        >
          <FileSignature className="h-3.5 w-3.5" />
          <span>Formulir Daftar</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("cek")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            subTab === "cek"
              ? "bg-white text-emerald-900 shadow-xs"
              : "text-slate-500 hover:text-emerald-900"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Cek Kelulusan</span>
        </button>
      </div>

      {subTab === "daftar" ? (
        <div className="space-y-6">
          {/* Formulir Pendaftaran */}
          <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-xs sm:p-8">
            <div className="mx-auto max-w-md text-center">
              <h2 className="text-xl font-extrabold text-slate-800">
                Pendaftaran Santri Baru TA 2026/2027
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Lengkapi berkas pendaftaran santri secara online lewat formulir
                interaktif di bawah ini.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-slate-100 pb-5 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2">
                <span className="block text-xs font-bold text-emerald-800">
                  Langkah 1
                </span>
                <span className="text-[10px] text-emerald-700">
                  Isi Formulir
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-2">
                <span className="block text-xs font-bold text-slate-400">
                  Langkah 2
                </span>
                <span className="text-[10px] text-slate-400">
                  Verifikasi Dokumen
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-2">
                <span className="block text-xs font-bold text-slate-400">
                  Langkah 3
                </span>
                <span className="text-[10px] text-slate-400">
                  Ujian Seleksi
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-500 uppercase">
                    Nama Lengkap Calon Santri
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Masukkan nama sesuai ijazah"
                    value={form.nama}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, nama: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-500 uppercase">
                    Nomor Induk Siswa Nasional (NISN)
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="Masukkan 10 digit NISN"
                    value={form.nisn}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, nisn: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-500 uppercase">
                    Nama Ayah / Ibu Kandung
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nama wali pendaftar"
                    value={form.wali}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, wali: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-500 uppercase">
                    Nomor WhatsApp Aktif
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Contoh: 08123456789"
                    value={form.whatsapp}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, whatsapp: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-500 uppercase">
                  Program Pendidikan Pilihan
                </label>
                <select
                  required
                  value={form.program}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, program: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  <option value="">Pilih salah satu jenjang pendidikan</option>
                  <option value="SD Islam Unggulan">
                    SD Islam Unggulan (Usia 6 - 12 Tahun)
                  </option>
                  <option value="Pesantren Tahfidz Anak">
                    Pesantren Tahfidz Anak (Usia 6 - 12 Tahun)
                  </option>
                  <option value="Pesantren Dewasa Putra">
                    Pesantren Dewasa Putra (Lulusan SMA/Umum)
                  </option>
                  <option value="Pesantren Dewasa Putri">
                    Pesantren Dewasa Putri (Lulusan SMA/Umum)
                  </option>
                </select>
              </div>

              {submitMsg && (
                <div
                  className={`rounded-xl p-3 text-xs font-semibold ${
                    submitMsg.type === "success"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {submitMsg.text}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {submitting
                      ? "Mengirim data ke database..."
                      : "Kirim Formulir Pendaftaran"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Dokumen Resmi & Download */}
          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center text-xs font-bold tracking-widest text-slate-500 uppercase">
                <span className="mr-2 h-4 w-1.5 rounded-full bg-emerald-600" />
                Dokumen Resmi &amp; Download
              </h2>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                {DOKUMEN_RESMI.length} Berkas Aktif
              </span>
            </div>
            <div className="space-y-3">
              {DOKUMEN_RESMI.map((doc) => (
                <div
                  key={doc.name}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${doc.color}`}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-bold text-slate-700 sm:text-sm">
                        {doc.name}
                      </h3>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {doc.meta}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/layanan"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-2xs transition hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <Download className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* Tab 2: Cek Kelulusan */
        <div className="space-y-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-xs sm:p-8">
          <div className="mx-auto max-w-md text-center">
            <h2 className="text-xl font-extrabold text-slate-800">
              Cek Status Kelulusan PPDB
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Masukkan 10 digit NISN calon santri untuk memeriksa hasil seleksi.
            </p>
          </div>

          <form
            onSubmit={handleCekKelulusan}
            className="mx-auto flex max-w-md gap-2"
          >
            <input
              type="text"
              placeholder="Masukkan 10 digit NISN..."
              value={searchNisn}
              onChange={(e) => setSearchNisn(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{searching ? "Mencari..." : "Cek Status"}</span>
            </button>
          </form>

          {cekError && (
            <p className="text-center text-xs font-semibold text-rose-600">
              {cekError}
            </p>
          )}

          {cekResult && (
            <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-3 border-b border-slate-200 pb-3 text-center">
                <h3 className="text-sm font-bold text-slate-800">
                  Data Santri Ditemukan
                </h3>
                {cekResult.tanggalDaftar && (
                  <p className="text-[10px] text-slate-400">
                    Terdaftar tanggal: {cekResult.tanggalDaftar}
                  </p>
                )}
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Nama Santri:</span>
                  <span className="font-bold text-slate-700">
                    {cekResult.nama}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">NISN:</span>
                  <span className="font-bold text-slate-700">
                    {cekResult.nisn}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Wali Santri:</span>
                  <span className="font-bold text-slate-700">
                    {cekResult.wali}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Program Studi:</span>
                  <span className="font-bold text-slate-700">
                    {cekResult.program}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span className="text-slate-400">Status Seleksi:</span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      cekResult.status.toLowerCase() === "diterima" ||
                      cekResult.status.toLowerCase() === "lulus"
                        ? "bg-emerald-100 text-emerald-700"
                        : cekResult.status.toLowerCase() === "pending"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {cekResult.status}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
