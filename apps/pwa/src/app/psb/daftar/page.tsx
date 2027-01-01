"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileSignature,
  FileText,
  Printer,
  Search,
  Share2,
  Upload,
} from "lucide-react";

type SubTab = "daftar" | "cek";

const DOCS = [
  { name: "Brosur & Rincian Biaya PSB 2026.pdf", meta: "Ukuran: 4.2 MB • Diunduh: 1,200x" },
  { name: "Formulir Pendaftaran Santri Baru.docx", meta: "Ukuran: 840 KB • Diunduh: 540x" },
  { name: "Tata Tertib & Buku Saku Santri.pdf", meta: "Ukuran: 1.8 MB • Diunduh: 890x" },
] as const;

export default function PsbDaftarPage() {
  const [subTab, setSubTab] = useState<SubTab>("daftar");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedMsg, setCopiedMsg] = useState("");
  const [regId, setRegId] = useState("");

  // Cek Kelulusan state
  const [nisnSearch, setNisnSearch] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<Record<string, unknown> | null>(null);
  const [searchNotFound, setSearchNotFound] = useState(false);

  const [form, setForm] = useState({
    nama_lengkap: "",
    nik: "",
    no_kk: "",
    jenis_kelamin: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    alamat: "",
    desa: "",
    kecamatan: "",
    kabupaten: "",
    provinsi: "",
    nama_ayah: "",
    nama_ibu: "",
    no_whatsapp: "",
    pendidikan_terakhir: "",
    asal_sekolah: "",
    program: "",
    // EMIS Optional
    nisn: "",
    anak_ke: "",
    jumlah_saudara: "",
    rt: "",
    rw: "",
    kode_pos: "",
    nik_ayah: "",
    pend_ayah: "",
    pek_ayah: "",
    nik_ibu: "",
    pend_ibu: "",
    pek_ibu: "",
    nama_wali: "",
    hub_wali: "",
    alamat_sekolah: "",
    hafalan_juz: "",
    metode_mengaji: "",
    no_kip: "",
    penerima_bantuan: "Tidak",
    kebutuhan_khusus: "",
    // Step 2 berkas filenames
    berkas_foto: "",
    berkas_kk: "",
    berkas_akta: "",
    berkas_bayar: "",
  });

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleStep1Next() {
    const required: [keyof typeof form, string][] = [
      ["nama_lengkap", "Nama Lengkap"],
      ["nik", "NIK Santri"],
      ["no_kk", "Nomor KK"],
      ["jenis_kelamin", "Jenis Kelamin"],
      ["tempat_lahir", "Tempat Lahir"],
      ["tanggal_lahir", "Tanggal Lahir"],
      ["alamat", "Alamat Jalan / Dusun"],
      ["desa", "Desa / Kelurahan"],
      ["kecamatan", "Kecamatan"],
      ["kabupaten", "Kabupaten / Kota"],
      ["provinsi", "Provinsi"],
      ["nama_ayah", "Nama Ayah Kandung"],
      ["nama_ibu", "Nama Ibu Kandung"],
      ["no_whatsapp", "No. HP / WhatsApp Aktif"],
      ["pendidikan_terakhir", "Pendidikan Terakhir"],
      ["asal_sekolah", "Asal Sekolah"],
      ["program", "Program Pendidikan Pilihan"],
    ];

    for (const [k, label] of required) {
      if (!form[k].trim()) {
        setErrorMsg(`Kolom wajib '${label}' belum diisi.`);
        return;
      }
    }
    setErrorMsg("");
    setStep(2);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!sbUrl || !sbKey) {
        throw new Error("Konfigurasi Supabase belum tersedia.");
      }

      const generatedCode = `PSB-${new Date().getFullYear()}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;

      const res = await fetch(`${sbUrl}/rest/v1/ppdb`, {
        method: "POST",
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          nama_lengkap: form.nama_lengkap.trim(),
          nik: form.nik.trim(),
          no_kk: form.no_kk.trim(),
          jenis_kelamin: form.jenis_kelamin,
          tempat_lahir: form.tempat_lahir.trim(),
          tanggal_lahir: form.tanggal_lahir,
          alamat: `${form.alamat.trim()}, ${form.desa.trim()}, ${form.kecamatan.trim()}, ${form.kabupaten.trim()}, ${form.provinsi.trim()}`,
          nama_ayah: form.nama_ayah.trim(),
          nama_ibu: form.nama_ibu.trim(),
          nama_wali: form.nama_wali.trim() || form.nama_ayah.trim(),
          no_whatsapp: form.no_whatsapp.trim(),
          pendidikan_terakhir: form.pendidikan_terakhir,
          asal_sekolah: form.asal_sekolah.trim(),
          program: form.program,
          nisn: form.nisn.trim() || null,
          status: "Pending",
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Gagal mengirim pendaftaran (${res.status}).`);
      }

      setRegId(generatedCode);
      setStep(3);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSearchNisn(e: React.FormEvent) {
    e.preventDefault();
    const q = nisnSearch.trim();
    if (!q) return;
    setSearchLoading(true);
    setSearchResult(null);
    setSearchNotFound(false);

    try {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!sbUrl || !sbKey) {
        setSearchNotFound(true);
        return;
      }
      const res = await fetch(
        `${sbUrl}/rest/v1/ppdb?nisn=eq.${encodeURIComponent(q)}&limit=1`,
        { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }
      );
      const rows = res.ok ? await res.json() : [];
      if (Array.isArray(rows) && rows[0]) {
        setSearchResult(rows[0] as Record<string, unknown>);
      } else {
        setSearchNotFound(true);
      }
    } catch {
      setSearchNotFound(true);
    } finally {
      setSearchLoading(false);
    }
  }

  async function handleCopyLink() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedMsg("Link disalin!");
      setTimeout(() => setCopiedMsg(""), 2000);
    } catch {
      // Ignore
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0f7a46]";
  const labelCls = "mb-1 block text-[11px] font-bold text-slate-700";

  return (
    <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
        <Link
          href="/psb"
          aria-label="Kembali"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f7a46]">
            Layanan Pendaftaran
          </p>
          <h1 className="text-base font-bold text-slate-800">
            Penerimaan Santri Baru (PSB)
          </h1>
        </div>
      </div>

      <div className="flex gap-1 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setSubTab("daftar")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            subTab === "daftar"
              ? "bg-white text-[#0f5c35] shadow-sm"
              : "text-slate-500"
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
              ? "bg-white text-[#0f5c35] shadow-sm"
              : "text-slate-500"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Cek Kelulusan</span>
        </button>
      </div>

      {subTab === "cek" ? (
        <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <h2 className="text-sm font-extrabold text-slate-800">
            Cek Status Hasil Seleksi
          </h2>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Cari status pendaftaran Anda secara real-time langsung ke database
            kami dengan memasukkan NISN terdaftar.
          </p>
          <form onSubmit={handleSearchNisn} className="space-y-2.5">
            <input
              type="number"
              value={nisnSearch}
              onChange={(e) => setNisnSearch(e.target.value)}
              placeholder="Masukkan 10 digit NISN Anda..."
              className={inputCls}
            />
            <button
              type="submit"
              disabled={searchLoading}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f7a46] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{searchLoading ? "Mencari..." : "Cari Data Santri"}</span>
            </button>
          </form>

          {searchResult && (
            <div className="rounded-xl border border-emerald-200 bg-white p-3 text-xs">
              <p className="font-extrabold text-slate-900">
                {String(searchResult.nama_lengkap || "Calon Santri")}
              </p>
              <p className="text-[11px] text-slate-500">
                Program: {String(searchResult.program || "-")}
              </p>
              <span className="mt-1.5 inline-block rounded-full bg-[#e6f6ee] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0f7a46]">
                Status: {String(searchResult.status || "Pending")}
              </span>
            </div>
          )}
          {searchNotFound && (
            <p className="text-center text-[11px] font-semibold text-rose-600">
              Data dengan NISN tersebut belum ditemukan.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-slate-800">
              Pendaftaran Santri Baru
            </h2>
            <p className="text-[11px] text-slate-500">
              Lengkapi berkas pendaftaran santri secara online lewat formulir
              interaktif di bawah ini.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f7a46] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <Share2 className="h-3 w-3" />
                <span>Bagikan Formulir</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700"
              >
                <Copy className="h-3 w-3" />
                <span>{copiedMsg || "Salin Link"}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="min-w-0 space-y-0.5">
              <span className="inline-block rounded-full bg-emerald-600 px-2 py-0.5 text-[8px] font-extrabold uppercase text-white">
                Dibuka
              </span>
              <p className="text-xs font-extrabold text-emerald-950">
                Gelombang 1 — TA 2027/2028
              </p>
              <p className="text-[10px] text-emerald-800">
                2027-01-01 s.d. 2027-03-31 • Biaya: Rp 100.000
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[8px] font-extrabold uppercase tracking-wider text-emerald-700">
                Sisa Kuota
              </p>
              <p className="text-xs font-extrabold text-emerald-950">
                100 / 100
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            {[
              { n: 1 as const, label: "Isi Data Diri" },
              { n: 2 as const, label: "Upload Berkas" },
              { n: 3 as const, label: "Kartu & Bukti" },
            ].map((s) => (
              <div
                key={s.n}
                className={`rounded-xl border px-2 py-2 text-[10px] font-bold ${
                  step === s.n
                    ? "border-emerald-200 bg-emerald-50 text-[#0f5c35]"
                    : step > s.n
                      ? "border-emerald-100 bg-emerald-50/40 text-[#0f7a46]"
                      : "border-slate-100 bg-slate-50 text-slate-400"
                }`}
              >
                <p className="text-[9px] uppercase">Langkah {s.n}</p>
                <p className="truncate">{s.label}</p>
              </div>
            ))}
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
              ⚠️ {errorMsg}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0f7a46]">
                    A. Identitas Calon Santri
                  </h3>
                  <div>
                    <label className={labelCls}>
                      Nama Lengkap (sesuai dokumen) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.nama_lengkap}
                      onChange={(e) => updateField("nama_lengkap", e.target.value)}
                      placeholder="Masukkan nama lengkap sesuai Akta / KK"
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>
                        NIK Santri (16 digit) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={16}
                        value={form.nik}
                        onChange={(e) => updateField("nik", e.target.value)}
                        placeholder="16 digit NIK"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>
                        Nomor KK (16 digit) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={16}
                        value={form.no_kk}
                        onChange={(e) => updateField("no_kk", e.target.value)}
                        placeholder="16 digit Nomor KK"
                        className={inputCls}
                      />
                    </div>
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
                      <option value="">Pilih</option>
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>
                        Tempat Lahir <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.tempat_lahir}
                        onChange={(e) => updateField("tempat_lahir", e.target.value)}
                        placeholder="Kota/Kab. lahir"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>
                        Tanggal Lahir <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={form.tanggal_lahir}
                        onChange={(e) => updateField("tanggal_lahir", e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0f7a46]">
                    B. Alamat Domisili
                  </h3>
                  <div>
                    <label className={labelCls}>
                      Alamat Jalan / Dusun <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.alamat}
                      onChange={(e) => updateField("alamat", e.target.value)}
                      placeholder="Nama jalan / dukuh / dusun"
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>
                        Desa / Kelurahan <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.desa}
                        onChange={(e) => updateField("desa", e.target.value)}
                        placeholder="Desa / Kelurahan"
                        className={inputCls}
                      />
                    </div>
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
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>
                        Kabupaten / Kota <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.kabupaten}
                        onChange={(e) => updateField("kabupaten", e.target.value)}
                        placeholder="Kabupaten / Kota"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>
                        Provinsi <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.provinsi}
                        onChange={(e) => updateField("provinsi", e.target.value)}
                        placeholder="Provinsi"
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0f7a46]">
                    C. Orang Tua / Wali &amp; Pendidikan
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>
                        Nama Ayah Kandung <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.nama_ayah}
                        onChange={(e) => updateField("nama_ayah", e.target.value)}
                        placeholder="Nama ayah sesuai KK"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>
                        Nama Ibu Kandung <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.nama_ibu}
                        onChange={(e) => updateField("nama_ibu", e.target.value)}
                        placeholder="Nama ibu sesuai KK"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>
                      No. HP / WhatsApp Aktif <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={form.no_whatsapp}
                      onChange={(e) => updateField("no_whatsapp", e.target.value)}
                      placeholder="Contoh: 08123456789"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      Pendidikan Terakhir <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.pendidikan_terakhir}
                      onChange={(e) =>
                        updateField("pendidikan_terakhir", e.target.value)
                      }
                      className={inputCls}
                    >
                      <option value="">Pilih</option>
                      <option value="Belum Sekolah">Belum Sekolah</option>
                      <option value="TK/RA">TK / RA</option>
                      <option value="SD/MI">SD / MI</option>
                      <option value="SMP/MTs">SMP / MTs</option>
                      <option value="SMA/MA/SMK">SMA / MA / SMK</option>
                      <option value="D3/S1/S2">D3 / S1 / S2</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>
                      Asal Sekolah / Sekolah Formal <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.asal_sekolah}
                      onChange={(e) => updateField("asal_sekolah", e.target.value)}
                      placeholder="Contoh: SD Negeri 1 Pilangwetan (atau '-')"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      Program Pendidikan Pilihan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.program}
                      onChange={(e) => updateField("program", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Pilih salah satu jenjang pendidikan</option>
                      <option value="Pesantren Tahfidz Anak">
                        Pesantren Tahfidz Anak (Usia 6 - 12 Tahun)
                      </option>
                      <option value="Pesantren Dewasa Putra">
                        Pesantren Dewasa Putra (Lulusan SMA/Umum)
                      </option>
                      <option value="Pesantren Dewasa Putri">
                        Pesantren Dewasa Putri (Lulusan SMA/Umum)
                      </option>
                      <option value="SD Islam Unggulan Asnawiyyah">
                        SD Islam Unggulan Asnawiyyah (Usia 6 - 12 Tahun)
                      </option>
                    </select>
                  </div>
                </div>

                <details className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <summary className="cursor-pointer text-xs font-extrabold text-slate-700">
                    Data Tambahan EMIS (Opsional — boleh dilengkapi nanti)
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className={labelCls}>NISN</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={form.nisn}
                          onChange={(e) => updateField("nisn", e.target.value)}
                          placeholder="10 digit"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Anak Ke-</label>
                        <input
                          type="number"
                          min={1}
                          value={form.anak_ke}
                          onChange={(e) => updateField("anak_ke", e.target.value)}
                          placeholder="1"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Saudara</label>
                        <input
                          type="number"
                          min={0}
                          value={form.jumlah_saudara}
                          onChange={(e) =>
                            updateField("jumlah_saudara", e.target.value)
                          }
                          placeholder="0"
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={labelCls}>Hafalan (Juz)</label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          step="0.5"
                          value={form.hafalan_juz}
                          onChange={(e) => updateField("hafalan_juz", e.target.value)}
                          placeholder="0"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Metode Mengaji</label>
                        <input
                          type="text"
                          value={form.metode_mengaji}
                          onChange={(e) =>
                            updateField("metode_mengaji", e.target.value)
                          }
                          placeholder="Yanbu'a / Iqro"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>
                </details>

                <button
                  type="button"
                  onClick={handleStep1Next}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#0f5c35] px-4 py-3 text-xs font-bold text-white shadow transition hover:bg-[#0a3f25]"
                >
                  <span>Lanjut ke Upload Berkas</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0f7a46]">
                  Upload Berkas Pendaftaran
                </h3>
                {[
                  { key: "berkas_foto" as const, label: "Pas Foto 3x4 Terbaru" },
                  { key: "berkas_kk" as const, label: "Scan / Foto Kartu Keluarga (KK)" },
                  { key: "berkas_akta" as const, label: "Scan / Foto Akta Kelahiran" },
                  { key: "berkas_bayar" as const, label: "Bukti Transfer Pendaftaran (Opsional)" },
                ].map((f) => (
                  <div
                    key={f.key}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <label className={labelCls}>{f.label}</label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-emerald-300 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600">
                      <Upload className="h-3.5 w-3.5 text-[#0f7a46]" />
                      <span className="truncate">
                        {form[f.key] || "Pilih berkas (JPG / PNG / PDF)"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) =>
                          updateField(
                            f.key,
                            e.target.files?.[0]?.name || ""
                          )
                        }
                      />
                    </label>
                  </div>
                ))}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 rounded-2xl bg-slate-100 px-4 py-3 text-xs font-bold text-slate-700"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#0f5c35] px-4 py-3 text-xs font-bold text-white disabled:opacity-60"
                  >
                    <span>
                      {submitting ? "Mengirim..." : "Kirim Pendaftaran"}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#0f7a46]" />
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
                    Kartu &amp; Bukti Pendaftaran
                  </p>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900">
                    {regId || "PSB-2027"}
                  </h3>
                </div>
                <div className="space-y-1 rounded-xl bg-white p-3 text-left text-[11px] text-slate-600">
                  <p>
                    <strong>Nama:</strong> {form.nama_lengkap}
                  </p>
                  <p>
                    <strong>Program:</strong> {form.program}
                  </p>
                  <p>
                    <strong>WhatsApp:</strong> {form.no_whatsapp}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f5c35] px-4 py-2 text-xs font-bold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak / Simpan Bukti</span>
                </button>
              </div>
            )}
          </form>

          <section className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800">
                Dokumen Resmi &amp; Download
              </h3>
              <span className="rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-bold text-[#0f7a46]">
                3 Berkas Aktif
              </span>
            </div>
            <div className="space-y-2">
              {DOCS.map((d) => (
                <div
                  key={d.name}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[#0f7a46]" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-slate-800">
                      {d.name}
                    </p>
                    <p className="text-[10px] text-slate-400">{d.meta}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
