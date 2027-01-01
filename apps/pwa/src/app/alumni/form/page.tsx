"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LocateFixed,
  Send,
} from "lucide-react";

const PROVINCES = [
  "ACEH", "SUMATERA UTARA", "SUMATERA BARAT", "RIAU", "JAMBI", "SUMATERA SELATAN",
  "BENGKULU", "LAMPUNG", "KEPULAUAN BANGKA BELITUNG", "KEPULAUAN RIAU", "DKI JAKARTA",
  "JAWA BARAT", "JAWA TENGAH", "DI YOGYAKARTA", "JAWA TIMUR", "BANTEN", "BALI",
  "NUSA TENGGARA BARAT", "NUSA TENGGARA TIMUR", "KALIMANTAN BARAT", "KALIMANTAN TENGAH",
  "KALIMANTAN SELATAN", "KALIMANTAN TIMUR", "KALIMANTAN UTARA", "SULAWESI UTARA",
  "SULAWESI TENGAH", "SULAWESI SELATAN", "SULAWESI TENGGARA", "GORONTALO",
  "SULAWESI BARAT", "MALUKU", "MALUKU UTARA", "PAPUA BARAT", "PAPUA",
];

export default function AlumniFormPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [gpsMsg, setGpsMsg] = useState("");

  const [form, setForm] = useState({
    nama_lengkap: "",
    jenis_kelamin: "",
    no_whatsapp: "",
    media_sosial: "",
    tahun_masuk: "",
    tahun_lulus: "",
    program_terakhir: "",
    kesibukan: "",
    instansi_perusahaan: "",
    kesan_pesan: "",
    provinsi: "",
    kabupaten: "",
    kecamatan: "",
    desa_kelurahan: "",
    alamat_lengkap: "",
    latitude: "",
    longitude: "",
    izin_publikasi: false,
  });

  function updateField(key: keyof typeof form, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleNextFrom1() {
    if (!form.nama_lengkap.trim() || !form.jenis_kelamin || !form.no_whatsapp.trim()) {
      setErrorMsg("Mohon lengkapi nama lengkap, jenis kelamin, dan nomor WhatsApp.");
      return;
    }
    setErrorMsg("");
    setStep(2);
  }

  function handleNextFrom2() {
    if (
      !form.tahun_masuk.trim() ||
      !form.tahun_lulus.trim() ||
      !form.program_terakhir ||
      !form.kesibukan
    ) {
      setErrorMsg("Mohon lengkapi tahun masuk, tahun lulus, program, dan kesibukan.");
      return;
    }
    setErrorMsg("");
    setStep(3);
  }

  function handleGPS() {
    if (!("geolocation" in navigator)) {
      setGpsMsg("Browser tidak mendukung GPS.");
      return;
    }
    setGpsMsg("Mengambil titik koordinat...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateField("latitude", String(pos.coords.latitude.toFixed(6)));
        updateField("longitude", String(pos.coords.longitude.toFixed(6)));
        setGpsMsg("Lokasi GPS berhasil ditandai.");
      },
      () => {
        setGpsMsg("Gagal mengambil lokasi GPS.");
      }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !form.provinsi ||
      !form.kabupaten.trim() ||
      !form.kecamatan.trim() ||
      !form.desa_kelurahan.trim() ||
      !form.alamat_lengkap.trim() ||
      !form.izin_publikasi
    ) {
      setErrorMsg(
        "Mohon lengkapi alamat domisili lengkap dan centang izin publikasi."
      );
      return;
    }

    setErrorMsg("");
    setSubmitting(true);

    try {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!sbUrl || !sbKey) {
        throw new Error("Konfigurasi Supabase belum tersedia.");
      }

      const res = await fetch(`${sbUrl}/rest/v1/alumni`, {
        method: "POST",
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          nama_lengkap: form.nama_lengkap.trim(),
          jenis_kelamin: form.jenis_kelamin,
          no_whatsapp: form.no_whatsapp.trim(),
          media_sosial: form.media_sosial.trim(),
          tahun_masuk: form.tahun_masuk.trim(),
          tahun_lulus: form.tahun_lulus.trim(),
          program_terakhir: form.program_terakhir,
          kesibukan: form.kesibukan,
          instansi_perusahaan: form.instansi_perusahaan.trim(),
          kesan_pesan: form.kesan_pesan.trim(),
          provinsi: form.provinsi,
          kabupaten: form.kabupaten.trim(),
          kecamatan: form.kecamatan.trim(),
          desa_kelurahan: form.desa_kelurahan.trim(),
          alamat_lengkap: form.alamat_lengkap.trim(),
          latitude: form.latitude,
          longitude: form.longitude,
          izin_publikasi: form.izin_publikasi ? "Ya" : "Tidak",
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Gagal menyimpan data (${res.status}).`);
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#0f7a46]">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h1 className="text-lg font-extrabold text-slate-900">
          Data Alumni Berhasil Disimpan!
        </h1>
        <p className="text-xs leading-relaxed text-slate-500">
          Terima kasih telah memperbarui data alumni HASANAH PPTQ Asnawiyyah.
        </p>
        <Link
          href="/alumni"
          className="inline-flex items-center justify-center rounded-xl bg-[#0f5c35] px-5 py-2.5 text-xs font-bold text-white"
        >
          Kembali ke Direktori Alumni
        </Link>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0f7a46]";
  const labelCls = "mb-1 block text-[11px] font-bold text-slate-700";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href="/alumni"
          aria-label="Kembali ke Alumni"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="leading-tight">
          <span className="inline-block rounded-lg bg-amber-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-700">
            HASANAH
          </span>
          <h1 className="mt-0.5 text-lg font-black text-slate-800">
            Update Data Alumni
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"
      >
        <div className="h-1.5 w-full bg-slate-100">
          <div
            className={`h-full bg-[#0f7a46] transition-all duration-300 ${
              step === 1 ? "w-1/3" : step === 2 ? "w-2/3" : "w-full"
            }`}
          />
        </div>

        <div className="space-y-4 p-5">
          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
              {errorMsg}
            </p>
          )}

          {step === 1 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  1. Identitas &amp; Kontak
                </h2>
                <p className="text-[11px] text-slate-500">
                  Masukkan data diri Anda saat ini.
                </p>
              </div>

              <div>
                <label className={labelCls}>
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.nama_lengkap}
                  onChange={(e) => updateField("nama_lengkap", e.target.value)}
                  placeholder="Sesuai ijazah"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  Jenis Kelamin <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.jenis_kelamin}
                  onChange={(e) => updateField("jenis_kelamin", e.target.value)}
                  className={inputCls}
                >
                  <option value="">Pilih...</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  Nomor WhatsApp Aktif <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={form.no_whatsapp}
                  onChange={(e) => updateField("no_whatsapp", e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  Link Media Sosial (Opsional)
                </label>
                <input
                  type="url"
                  value={form.media_sosial}
                  onChange={(e) => updateField("media_sosial", e.target.value)}
                  placeholder="Link FB / IG / TikTok"
                  className={inputCls}
                />
              </div>

              <button
                type="button"
                onClick={handleNextFrom1}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f7a46] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0f5c35]"
              >
                <span>Lanjut</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  2. Riwayat &amp; Aktivitas
                </h2>
                <p className="text-[11px] text-slate-500">
                  Riwayat saat di pesantren dan aktivitas saat ini.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Tahun Masuk <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1980}
                    max={2050}
                    value={form.tahun_masuk}
                    onChange={(e) => updateField("tahun_masuk", e.target.value)}
                    placeholder="YYYY"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Tahun Lulus <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1980}
                    max={2050}
                    value={form.tahun_lulus}
                    onChange={(e) => updateField("tahun_lulus", e.target.value)}
                    placeholder="YYYY"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Program Terakhir <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.program_terakhir}
                  onChange={(e) =>
                    updateField("program_terakhir", e.target.value)
                  }
                  className={inputCls}
                >
                  <option value="">Pilih...</option>
                  <option value="SD Islam Unggulan">SD Islam Unggulan</option>
                  <option value="Tahfidz Anak Putra/Putri">
                    Tahfidz Anak Putra/Putri
                  </option>
                  <option value="Tahfidz Dewasa Putra">
                    Tahfidz Dewasa Putra
                  </option>
                  <option value="Tahfidz Dewasa Putri">
                    Tahfidz Dewasa Putri
                  </option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  Kesibukan Saat Ini <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.kesibukan}
                  onChange={(e) => updateField("kesibukan", e.target.value)}
                  className={inputCls}
                >
                  <option value="">Pilih...</option>
                  <option value="Kuliah">Kuliah</option>
                  <option value="Bekerja">Bekerja</option>
                  <option value="Wirausaha">Wirausaha</option>
                  <option value="Mengabdi">Mengabdi di Pesantren Lain</option>
                  <option value="Ibu Rumah Tangga">Ibu Rumah Tangga</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  Instansi/Perusahaan (Opsional)
                </label>
                <input
                  type="text"
                  value={form.instansi_perusahaan}
                  onChange={(e) =>
                    updateField("instansi_perusahaan", e.target.value)
                  }
                  placeholder="Tempat kuliah/kerja"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  Kesan &amp; Pesan / Testimoni (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={form.kesan_pesan}
                  onChange={(e) => updateField("kesan_pesan", e.target.value)}
                  placeholder="Tuliskan memori indah Anda..."
                  className={inputCls}
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleNextFrom2}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f7a46] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <span>Lanjut</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  3. Domisili &amp; Konfirmasi
                </h2>
                <p className="text-[11px] text-slate-500">
                  Bantu kami memetakan persebaran alumni.
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5">
                <div className="text-[10px] text-emerald-900">
                  <p className="font-bold">Titik GPS (Opsional)</p>
                  <p className="text-emerald-700">
                    {form.latitude && form.longitude
                      ? `${form.latitude}, ${form.longitude}`
                      : gpsMsg || "Belum ditandai"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGPS}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-bold text-[#0f7a46] shadow-xs"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  <span>GPS</span>
                </button>
              </div>

              <div>
                <label className={labelCls}>
                  Provinsi <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.provinsi}
                  onChange={(e) => updateField("provinsi", e.target.value)}
                  className={inputCls}
                >
                  <option value="">Pilih Provinsi</option>
                  {PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  Kabupaten / Kota <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.kabupaten}
                  onChange={(e) => updateField("kabupaten", e.target.value)}
                  placeholder="Contoh: Kab. Demak"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Kecamatan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.kecamatan}
                    onChange={(e) => updateField("kecamatan", e.target.value)}
                    placeholder="Kecamatan"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Desa / Kelurahan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.desa_kelurahan}
                    onChange={(e) =>
                      updateField("desa_kelurahan", e.target.value)
                    }
                    placeholder="Desa/Kel."
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Alamat Lengkap <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={form.alamat_lengkap}
                  onChange={(e) => updateField("alamat_lengkap", e.target.value)}
                  placeholder="Jalan, RT/RW, Desa, Kecamatan"
                  className={inputCls}
                />
              </div>

              <label className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-[11px] leading-snug text-slate-600">
                <input
                  type="checkbox"
                  checked={form.izin_publikasi}
                  onChange={(e) =>
                    updateField("izin_publikasi", e.target.checked)
                  }
                  className="mt-0.5 accent-[#0f7a46]"
                />
                <span>
                  Saya mengizinkan data ini (kecuali nomor kontak) ditampilkan
                  dalam direktori alumni HASANAH.{" "}
                  <span className="text-rose-500">*</span>
                </span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f7a46] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{submitting ? "Menyimpan..." : "Simpan Data"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
