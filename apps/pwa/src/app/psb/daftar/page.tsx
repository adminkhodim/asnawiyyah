"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Send } from "lucide-react";

export default function PsbDaftarPage() {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    program: "",
    nama_lengkap: "",
    jenis_kelamin: "",
    tanggal_lahir: "",
    asal_sekolah: "",
    nama_wali: "",
    no_whatsapp: "",
    alamat: "",
  });

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !form.program ||
      !form.nama_lengkap.trim() ||
      !form.jenis_kelamin ||
      !form.nama_wali.trim() ||
      !form.no_whatsapp.trim() ||
      !form.alamat.trim()
    ) {
      setErrorMsg("Mohon lengkapi seluruh kolom bertanda * terlebih dahulu.");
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

      const res = await fetch(`${sbUrl}/rest/v1/ppdb`, {
        method: "POST",
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          program: form.program,
          nama_lengkap: form.nama_lengkap.trim(),
          jenis_kelamin: form.jenis_kelamin,
          tanggal_lahir: form.tanggal_lahir || null,
          asal_sekolah: form.asal_sekolah.trim(),
          nama_wali: form.nama_wali.trim(),
          no_whatsapp: form.no_whatsapp.trim(),
          alamat: form.alamat.trim(),
          status: "Pending",
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Gagal mengirim pendaftaran (${res.status}).`);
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
          Pendaftaran Berhasil Dikirim!
        </h1>
        <p className="text-xs leading-relaxed text-slate-500">
          Terima kasih. Data pendaftaran <strong>{form.nama_lengkap}</strong>{" "}
          telah masuk ke sistem panitia PSB PPTQ Asnawiyyah. Panitia akan segera
          menghubungi Anda melalui WhatsApp.
        </p>
        <Link
          href="/psb"
          className="inline-flex items-center justify-center rounded-xl bg-[#0f5c35] px-5 py-2.5 text-xs font-bold text-white"
        >
          Kembali ke Info PSB
        </Link>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0f7a46]";
  const labelCls = "mb-1 block text-[11px] font-bold text-slate-700";

  return (
    <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
        <Link
          href="/psb"
          aria-label="Kembali ke PSB"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f7a46]">
            PSB 2027/2028
          </p>
          <h1 className="text-base font-bold text-slate-800">
            Formulir Pendaftaran Santri Baru
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {errorMsg && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}

        <div>
          <label className={labelCls}>
            Program Pilihan <span className="text-rose-500">*</span>
          </label>
          <select
            value={form.program}
            onChange={(e) => updateField("program", e.target.value)}
            className={inputCls}
          >
            <option value="">Pilih program...</option>
            <option value="SD Islam Unggulan Asnawiyyah">
              SD Islam Unggulan Asnawiyyah
            </option>
            <option value="Pesantren Tahfidz Anak">
              Pesantren Tahfidz Anak
            </option>
            <option value="Pesantren Dewasa Putra">
              Pesantren Dewasa Putra
            </option>
            <option value="Pesantren Dewasa Putri">
              Pesantren Dewasa Putri
            </option>
          </select>
        </div>

        <div>
          <label className={labelCls}>
            Nama Lengkap Calon Santri <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.nama_lengkap}
            onChange={(e) => updateField("nama_lengkap", e.target.value)}
            placeholder="Sesuai Akta Kelahiran / KK"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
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
            <label className={labelCls}>Tanggal Lahir</label>
            <input
              type="date"
              value={form.tanggal_lahir}
              onChange={(e) => updateField("tanggal_lahir", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Asal Sekolah (Opsional)</label>
          <input
            type="text"
            value={form.asal_sekolah}
            onChange={(e) => updateField("asal_sekolah", e.target.value)}
            placeholder="TK / SD / SMP / SMA asal"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>
            Nama Orang Tua / Wali <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.nama_wali}
            onChange={(e) => updateField("nama_wali", e.target.value)}
            placeholder="Nama lengkap ayah/ibu/wali"
            className={inputCls}
          />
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
            Alamat Lengkap <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={2}
            value={form.alamat}
            onChange={(e) => updateField("alamat", e.target.value)}
            placeholder="Desa, RT/RW, Kecamatan, Kabupaten/Kota"
            className={inputCls}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f7a46] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0f5c35] disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{submitting ? "Mengirim..." : "Kirim Pendaftaran"}</span>
        </button>
      </form>
    </div>
  );
}
