"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Handshake, HeartHandshake, Landmark, UserCheck } from "lucide-react";

interface AlumniItem {
  id: string | number;
  nama: string;
  angkatan?: string;
  profesi?: string;
  instansi?: string;
  testimoni?: string;
  foto?: string;
}

const STUDI_LANJUTAN = [
  "Universitas Al-Azhar (Mesir)",
  "UIN Walisongo Semarang",
  "UIN Sunan Kalijaga Yogyakarta",
  "Universitas Diponegoro (UNDIP)",
  "Pesantren Salafiyyah / Tahfidz Lanjutan",
];

const AGENDA_HASANAH = [
  {
    title: "Silaturahmi Akbar & Reuni",
    desc: "Agenda temu alumni antar-angkatan yang diselenggarakan setiap tahun.",
    Icon: Handshake,
  },
  {
    title: "Kajian Sanad & Halaqah",
    desc: "Forum pendalaman kitab dan muraja'ah hafalan berkala bagi seluruh alumni.",
    Icon: BookOpen,
  },
  {
    title: "Khidmat & Beasiswa Santri",
    desc: "Program kepedulian sosial alumni dan bantuan pendidikan bagi santri berprestasi.",
    Icon: HeartHandshake,
  },
];

const AVATAR_COLORS = [
  "bg-emerald-600",
  "bg-amber-600",
  "bg-blue-600",
  "bg-purple-600",
];

export default function AlumniPage() {
  const [items, setItems] = useState<AlumniItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(
      `${sbUrl}/rest/v1/alumni?izin_publikasi=eq.Ya&order=id.desc&select=*`,
      {
        headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
      }
    )
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!Array.isArray(data)) return;
        setItems(
          data.map((item: Record<string, unknown>, idx: number) => ({
            id: String(item.id || idx),
            nama: String(item.nama_lengkap || item.nama || "Alumni"),
            angkatan: String(item.tahun_lulus || item.tahun_masuk || "-"),
            profesi: String(item.kesibukan || ""),
            instansi: String(item.instansi_perusahaan || item.kabupaten || ""),
            testimoni: String(item.kesan_pesan || ""),
            foto: String(item.foto || item.foto_url || ""),
          }))
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
            HIMPUNAN ALUMNI PESANTREN
          </p>
          <h1 className="text-xl font-extrabold text-slate-900">
            Jaringan &amp; Kiprah Alumni (HASANAH)
          </h1>
        </div>
      </div>

      {/* Hero Banner Hijau */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a3c25] via-[#0d5434] to-[#116b43] p-8 text-white shadow-md sm:p-10">
        <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold tracking-wider text-slate-950 uppercase">
          HASANAH
        </span>
        <h2 className="mt-4 text-2xl font-extrabold sm:text-4xl">
          Himpunan Alumni PPTQ Asnawiyyah
        </h2>
        <p className="mt-2 text-xs italic text-emerald-100/90 sm:text-sm">
          &ldquo;Sambung Sanad, Rekat Silaturahmi, dan Berkhidmat untuk
          Ummat&rdquo;
        </p>
      </div>

      {/* Section Header */}
      <div className="flex items-center gap-2">
        <span className="h-4 w-1 rounded-full bg-emerald-600" />
        <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
          KIPRAH &amp; TESTIMONI ALUMNI
        </h2>
      </div>

      {/* Grid 3 Kolom */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat data alumni...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Belum ada data alumni terpublikasi.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {items.map((item, idx) => {
            const badgeText = item.instansi || item.profesi;
            const avatarBg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            const initials = item.nama
              .split(" ")
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase();

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white ${avatarBg}`}
                    >
                      {item.foto ? (
                        <img
                          src={item.foto}
                          alt={item.nama}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {item.nama}
                      </h3>
                      <p className="text-[11px] font-semibold text-emerald-700">
                        Alumni Angkatan {item.angkatan || "-"}
                      </p>
                    </div>
                  </div>

                  {badgeText && (
                    <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800">
                      {badgeText}
                    </span>
                  )}

                  {item.testimoni && (
                    <p className="text-xs italic leading-relaxed text-slate-600">
                      &ldquo;{item.testimoni}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sebaran Studi Lanjutan Alumni */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-emerald-600" />
          <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
            SEBARAN STUDI LANJUTAN ALUMNI
          </h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {STUDI_LANJUTAN.map((kampus) => (
            <span
              key={kampus}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs"
            >
              <Landmark className="h-3.5 w-3.5 text-emerald-700" />
              <span>{kampus}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Agenda & Kegiatan Forum HASANAH */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-center text-base font-extrabold text-slate-900">
          Agenda &amp; Kegiatan Forum HASANAH
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {AGENDA_HASANAH.map(({ title, desc, Icon }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5"
            >
              <Icon className="h-5 w-5 text-emerald-700" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner Hijau */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0a4a2e] to-[#0f6840] p-8 text-center text-white shadow-md sm:p-10">
        <h2 className="text-lg font-extrabold sm:text-xl">
          Apakah Anda Alumni PPTQ Asnawiyyah?
        </h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-emerald-100/90">
          Mari perbarui data alumni Anda dan tetap terhubung dengan jaringan
          silaturahmi HASANAH.
        </p>
        <div className="mt-5">
          <Link
            href="/kehidupan-santri/ikatan-alumni/form-data-alumni"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-300"
          >
            <UserCheck className="h-4 w-4" />
            <span>Update Data Alumni (Form)</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
