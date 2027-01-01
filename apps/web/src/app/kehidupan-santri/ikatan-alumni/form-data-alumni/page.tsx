"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Crosshair, Send } from "lucide-react";

interface WilayahItem {
  id: string;
  name: string;
}

export default function AlumniFormPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    nama: "",
    jenis_kelamin: "",
    whatsapp: "",
    medsos: "",
    tahun_masuk: "",
    tahun_lulus: "",
    program_terakhir: "",
    kesibukan: "",
    instansi: "",
    testimoni: "",
    provinsi: "",
    kabupaten: "",
    kecamatan: "",
    desa: "",
    alamat: "",
    izin_publikasi: false,
    lat: -6.95,
    lng: 110.75,
  });

  const [provinces, setProvinces] = useState<WilayahItem[]>([]);
  const [regencies, setRegencies] = useState<WilayahItem[]>([]);
  const [districts, setDistricts] = useState<WilayahItem[]>([]);
  const [villages, setVillages] = useState<WilayahItem[]>([]);
  const [provId, setProvId] = useState("");
  const [regId, setRegId] = useState("");
  const [distId, setDistId] = useState("");
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<unknown>(null);

  useEffect(() => {
    fetch("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setProvinces(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!provId) {
      setRegencies([]);
      return;
    }
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${provId}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setRegencies(data);
      })
      .catch(() => {});
  }, [provId]);

  useEffect(() => {
    if (!regId) {
      setDistricts([]);
      return;
    }
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${regId}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setDistricts(data);
      })
      .catch(() => {});
  }, [regId]);

  useEffect(() => {
    if (!distId) {
      setVillages([]);
      return;
    }
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${distId}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setVillages(data);
      })
      .catch(() => {});
  }, [distId]);

  useEffect(() => {
    if (step !== 3 || !mapContainerRef.current || mapInstanceRef.current) return;

    const cssId = "leaflet-css-cdn";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const initMap = () => {
      const L = (window as unknown as { L?: Record<string, unknown> }).L;
      if (!L || !mapContainerRef.current || mapInstanceRef.current) return;
      const mapFn = L.map as (el: HTMLElement, opts: Record<string, unknown>) => {
        on: (ev: string, cb: () => void) => void;
        getCenter: () => { lat: number; lng: number };
      };
      const tileLayerFn = L.tileLayer as (url: string, opts: Record<string, unknown>) => {
        addTo: (m: unknown) => void;
      };
      const map = mapFn(mapContainerRef.current, {
        center: [form.lat, form.lng],
        zoom: 10,
      });
      tileLayerFn("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);
      map.on("moveend", () => {
        const c = map.getCenter();
        setForm((prev) => ({
          ...prev,
          lat: Number(c.lat.toFixed(6)),
          lng: Number(c.lng.toFixed(6)),
        }));
      });
      mapInstanceRef.current = map;
    };

    if ((window as unknown as { L?: unknown }).L) {
      initMap();
    } else {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = initMap;
      document.body.appendChild(script);
    }
  }, [step, form.lat, form.lng]);

  function updateField(key: keyof typeof form, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.provinsi || !form.kabupaten || !form.alamat || !form.izin_publikasi) {
      setErrorMsg("Mohon lengkapi alamat domisili dan centang persetujuan.");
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
          nama_lengkap: form.nama,
          jenis_kelamin: form.jenis_kelamin,
          no_whatsapp: form.whatsapp,
          media_sosial: form.medsos,
          tahun_masuk: form.tahun_masuk,
          tahun_lulus: form.tahun_lulus,
          program_terakhir: form.program_terakhir,
          kesibukan: form.kesibukan,
          instansi_perusahaan: form.instansi,
          kesan_pesan: form.testimoni,
          provinsi: form.provinsi,
          kabupaten: form.kabupaten,
          kecamatan: form.kecamatan,
          desa_kelurahan: form.desa,
          alamat_lengkap: form.alamat,
          latitude: form.lat,
          longitude: form.lng,
          izin_publikasi: form.izin_publikasi ? "Ya" : "Tidak",
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(
          errBody?.message || `Gagal menyimpan data (${res.status}).`
        );
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/kehidupan-santri/ikatan-alumni"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="text-right">
          <span className="inline-block rounded-full bg-amber-100 px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-800 uppercase">
            HASANAH
          </span>
          <h1 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
            Update Data Alumni
          </h1>
        </div>
      </div>

      {submitted ? (
        <div className="space-y-4 rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="text-xl font-extrabold text-slate-900">
            Data Alumni Berhasil Disimpan!
          </h2>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-600">
            Terima kasih telah memperbarui data Anda. Semoga silaturahmi
            keluarga besar PPTQ Asnawiyyah senantiasa terjaga.
          </p>
          <Link
            href="/kehidupan-santri/ikatan-alumni"
            className="inline-block rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white"
          >
            Kembali ke Halaman Alumni
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs"
        >
          {/* Progress Bar */}
          <div className="h-1.5 w-full bg-slate-100">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {step === 1 && (
              <>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-extrabold text-emerald-800">
                    1
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Identitas &amp; Kontak
                    </h2>
                    <p className="text-xs text-slate-500">
                      Masukkan data diri Anda saat ini.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Nama Lengkap <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Sesuai ijazah"
                      value={form.nama}
                      onChange={(e) => updateField("nama", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Jenis Kelamin <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={form.jenis_kelamin}
                      onChange={(e) =>
                        updateField("jenis_kelamin", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    >
                      <option value="">Pilih...</option>
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Nomor WhatsApp Aktif{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="Contoh: 081234567890"
                      value={form.whatsapp}
                      onChange={(e) => updateField("whatsapp", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Link Media Sosial (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Link FB / IG / TikTok"
                      value={form.medsos}
                      onChange={(e) => updateField("medsos", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700">
                      Upload Foto Terbaru (Opsional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1 file:text-xs file:font-semibold"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.nama || !form.jenis_kelamin || !form.whatsapp) {
                        setErrorMsg("Mohon lengkapi kolom wajib (*).");
                        return;
                      }
                      setErrorMsg("");
                      setStep(2);
                    }}
                    className="rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                  >
                    Lanjut →
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-extrabold text-emerald-800">
                    2
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Riwayat &amp; Aktivitas
                    </h2>
                    <p className="text-xs text-slate-500">
                      Riwayat saat di pesantren dan aktivitas saat ini.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Tahun Masuk <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="YYYY"
                      value={form.tahun_masuk}
                      onChange={(e) =>
                        updateField("tahun_masuk", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Tahun Lulus <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="YYYY"
                      value={form.tahun_lulus}
                      onChange={(e) =>
                        updateField("tahun_lulus", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Program Terakhir <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.program_terakhir}
                      onChange={(e) =>
                        updateField("program_terakhir", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    >
                      <option value="">Pilih...</option>
                      <option value="SD Islam Unggulan">SD Islam Unggulan</option>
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
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Kesibukan Saat Ini <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.kesibukan}
                      onChange={(e) => updateField("kesibukan", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    >
                      <option value="">Pilih...</option>
                      <option value="Mahasiswa">Mahasiswa</option>
                      <option value="Bekerja / Karyawan">
                        Bekerja / Karyawan
                      </option>
                      <option value="Wirausaha">Wirausaha</option>
                      <option value="Guru / Ustadz">Guru / Ustadz</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Instansi/Perusahaan (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Tempat kuliah/kerja"
                      value={form.instansi}
                      onChange={(e) => updateField("instansi", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Kesan &amp; Pesan / Testimoni (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tuliskan memori indah Anda..."
                    value={form.testimoni}
                    onChange={(e) => updateField("testimoni", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    ← Kembali
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                  >
                    Lanjut →
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-extrabold text-emerald-800">
                    3
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Domisili &amp; Peta
                    </h2>
                    <p className="text-xs text-slate-500">
                      Bantu kami memetakan pesebaran alumni.
                    </p>
                  </div>
                </div>

                <div className="relative h-56 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <div ref={mapContainerRef} className="h-full w-full z-0" />
                  <div className="pointer-events-none absolute top-3 left-1/2 z-[400] -translate-x-1/2 rounded-full bg-white/95 px-4 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm">
                    Geser peta untuk menandai titik lokasi domisili Anda.
                  </div>
                  <div className="pointer-events-none absolute top-1/2 left-1/2 z-[400] -translate-x-1/2 -translate-y-1/2 text-emerald-700">
                    <Crosshair className="h-7 w-7 drop-shadow" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Provinsi <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={provId}
                      onChange={(e) => {
                        const id = e.target.value;
                        const found = provinces.find((p) => p.id === id);
                        setProvId(id);
                        setRegId("");
                        setDistId("");
                        updateField("provinsi", found?.name || "");
                        updateField("kabupaten", "");
                        updateField("kecamatan", "");
                        updateField("desa", "");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    >
                      <option value="">Pilih Provinsi</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Kabupaten / Kota <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      disabled={!provId}
                      value={regId}
                      onChange={(e) => {
                        const id = e.target.value;
                        const found = regencies.find((r) => r.id === id);
                        setRegId(id);
                        setDistId("");
                        updateField("kabupaten", found?.name || "");
                        updateField("kecamatan", "");
                        updateField("desa", "");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white disabled:opacity-60"
                    >
                      <option value="">Pilih Kabupaten/Kota</option>
                      {regencies.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Kecamatan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      disabled={!regId}
                      value={distId}
                      onChange={(e) => {
                        const id = e.target.value;
                        const found = districts.find((d) => d.id === id);
                        setDistId(id);
                        updateField("kecamatan", found?.name || "");
                        updateField("desa", "");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white disabled:opacity-60"
                    >
                      <option value="">Pilih Kecamatan</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Desa / Kelurahan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      disabled={!distId}
                      value={form.desa}
                      onChange={(e) => updateField("desa", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white disabled:opacity-60"
                    >
                      <option value="">Pilih Desa/Kelurahan</option>
                      {villages.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Alamat Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Jalan, RT/RW, Desa, Kecamatan"
                    value={form.alamat}
                    onChange={(e) => updateField("alamat", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.izin_publikasi}
                    onChange={(e) =>
                      updateField("izin_publikasi", e.target.checked)
                    }
                    className="mt-0.5 rounded border-slate-300 text-emerald-700"
                  />
                  <span>
                    Saya mengizinkan data ini (kecuali nomor kontak) ditampilkan
                    dalam direktori alumni HASANAH.{" "}
                    <span className="text-rose-500">*</span>
                  </span>
                </label>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    ← Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{submitting ? "Menyimpan..." : "Simpan Data"}</span>
                  </button>
                </div>
              </>
            )}

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
