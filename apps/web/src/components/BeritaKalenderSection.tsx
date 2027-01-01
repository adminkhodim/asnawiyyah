"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface BeritaItem {
  id: string;
  slug?: string;
  judul: string;
  kategori: string;
  tanggal: string;
  ringkasan: string;
  gambar?: string;
  views?: number;
}

const DEFAULT_BERITA: BeritaItem[] = [
  {
    id: "berita-1",
    judul:
      "Ning Nawal Arafah Yasin Ajak Santri Asnawiyyah Jadikan Hafalan Al-Qur'an...",
    kategori: "KEGIATAN",
    tanggal: "17 Desember 2026",
    ringkasan:
      "Melalui Jalsah Qur'aniyah ini, para santri diajak untuk tidak berhenti pada rutinitas menambah dan menjaga hafalan.",
    views: 7,
  },
  {
    id: "berita-2",
    judul:
      "Melatih Kedisiplinan Siswa, SD Islam Unggulan Asnawiyyah Gelar Pramuka Setiap Sabtu",
    kategori: "ARTIKEL",
    tanggal: "18 November 2026",
    ringkasan: "",
    views: 16,
  },
  {
    id: "berita-3",
    judul:
      "Lindungi Generasi Sehat, Puskesmas Kebonagung Laksanakan Imunisasi DT dan TD...",
    kategori: "SOSIAL",
    tanggal: "13 November 2026",
    ringkasan: "",
    views: 12,
  },
];

interface AgendaItem {
  id: string;
  day: string;
  month: string;
  title: string;
  loc: string;
}

const DEFAULT_AGENDA: AgendaItem[] = [
  {
    id: "ag-1",
    day: "20",
    month: "AGU",
    title: "Kajian Rutin Ahad Pagi Bersama Masyayikh",
    loc: "Masjid Jami' Ma'had • 06:00 WIB",
  },
  {
    id: "ag-2",
    day: "28",
    month: "AGU",
    title: "Simulasi Tes Masuk & Wawancara Gelombang 1",
    loc: "Gedung Aula Utama • 08:00 WIB",
  },
];

const PPDB_STEPS = [
  {
    num: "1",
    title: "Buat Akun & Isi Form",
    desc: "Isi biodata santri dan unggah berkas administrasi dasar.",
  },
  {
    num: "2",
    title: "Ujian Seleksi",
    desc: "Tes membaca Al-Qur'an, wawancara santri & wali santri.",
  },
  {
    num: "3",
    title: "Pengumuman Hasil",
    desc: "Hasil seleksi dapat diakses langsung via portal online & WA.",
  },
  {
    num: "4",
    title: "Daftar Ulang",
    desc: "Konfirmasi kuota kamar, seragam, dan jadwal masuk asrama.",
  },
];

function formatTanggal(iso?: string): string {
  if (!iso) return "Terbaru";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function BeritaKalenderSection() {
  const [beritaList, setBeritaList] = useState<BeritaItem[]>(DEFAULT_BERITA);
  const [agendaList, setAgendaList] = useState<AgendaItem[]>(DEFAULT_AGENDA);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(
      `${sbUrl}/rest/v1/berita?status=eq.Publish&order=created_at.desc&limit=3`,
      {
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
        },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted || !Array.isArray(list) || list.length === 0) return;
        setBeritaList(
          list.map((item: Record<string, unknown>, idx: number) => {
            const rawKonten = String(item.ringkasan || item.isi || item.konten || "");
            const cleanText = rawKonten.replace(/<[^>]+>/g, "").trim();
            return {
              id: String(item.id || `berita-${idx}`),
              slug: item.slug ? String(item.slug) : undefined,
              judul: String(item.judul || item.title || "Berita Pesantren"),
              kategori: String(item.kategori || "KEGIATAN").toUpperCase(),
              tanggal: formatTanggal(
                String(item.tanggal || item.created_at || "")
              ),
              ringkasan:
                cleanText.length > 140
                  ? `${cleanText.slice(0, 140)}...`
                  : cleanText,
              gambar: String(item.gambar_url || item.gambar || item.image || ""),
              views: Number(item.views || 0),
            };
          })
        );
      })
      .catch(() => {});

    fetch(
      `${sbUrl}/rest/v1/jadwal_kegiatan?status=eq.Aktif&or=(tipe.eq.bulanan,tipe.eq.tahunan)&order=urutan.asc&limit=4`,
      {
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
        },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (!mounted || !Array.isArray(rows) || rows.length === 0) return;
        setAgendaList(
          rows.map((r: Record<string, unknown>, idx: number) => ({
            id: String(r.id || `ag-${idx}`),
            day: String(idx + 1).padStart(2, "0"),
            month: String(r.tipe || "AGENDA").slice(0, 3).toUpperCase(),
            title: String(r.kegiatan || "Agenda Pesantren"),
            loc: [r.waktu, r.deskripsi].filter(Boolean).join(" • "),
          }))
        );
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const headline = beritaList[0] || DEFAULT_BERITA[0];
  const subBerita = beritaList.slice(1, 3);

  return (
    <section className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:px-6 lg:px-8">
      {/* Headline & Agenda */}
      <div id="berita" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">Headline</h2>
            <Link
              href="/berita"
              className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase hover:underline"
            >
              BERITA SELENGKAPNYA ›
            </Link>
          </div>

          {/* Headline Utama */}
          <div className="grid grid-cols-1 gap-5 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs sm:grid-cols-12">
            <div className="h-48 overflow-hidden rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 sm:col-span-5">
              {headline.gambar && (
                <img
                  src={headline.gambar}
                  alt={headline.judul}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="flex flex-col justify-between space-y-3 sm:col-span-7">
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-emerald-700">
                  {headline.kategori} •{" "}
                  <span className="font-normal text-slate-500">
                    {headline.tanggal}
                  </span>
                  {typeof headline.views === "number" && (
                    <span className="ml-2 font-normal text-slate-400">
                      • 👁 {headline.views}
                    </span>
                  )}
                </p>
                <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                  {headline.judul}
                </h3>
                <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {headline.ringkasan}
                </p>
              </div>
              <Link
                href={`/berita/${headline.slug || headline.id}`}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                Baca Selengkapnya →
              </Link>
            </div>
          </div>

          {/* 2 Sub-Berita di Bawah Headline */}
          {subBerita.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {subBerita.map((item) => (
                <Link
                  key={item.id}
                  href={`/berita/${item.slug || item.id}`}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:shadow-md"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950">
                    {item.gambar && (
                      <img
                        src={item.gambar}
                        alt={item.judul}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-[10px] font-bold text-emerald-700">
                      {item.kategori} •{" "}
                      <span className="font-normal text-slate-500">
                        {item.tanggal}
                      </span>
                    </p>
                    <h4 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900">
                      {item.judul}
                    </h4>
                    {typeof item.views === "number" && (
                      <p className="text-[10px] text-slate-400">
                        👁 {item.views}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Agenda Pesantren */}
        <div id="kalender" className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Agenda Pesantren
              </h3>
              <Link
                href="/kehidupan-santri/jadwal-kegiatan"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Lihat Semua ›
              </Link>
            </div>
            <div className="space-y-4">
              {agendaList.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                    <span className="text-sm font-extrabold leading-none">
                      {item.day}
                    </span>
                    <span className="text-[9px] font-bold uppercase">
                      {item.month}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.loc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fast-Track PPDB */}
      <div
        id="ppdb"
        className="rounded-3xl bg-gradient-to-br from-[#0b3b24] to-[#082c1a] p-6 text-white shadow-lg sm:p-10"
      >
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
              FAST-TRACK ADMISSION
            </p>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Alur Pendaftaran Santri Baru (PPDB)
            </h2>
          </div>
          <span className="self-start rounded-full border border-emerald-500/30 bg-emerald-900/60 px-4 py-1.5 text-xs font-semibold text-emerald-200">
            Tahun Ajaran 2026/2027
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PPDB_STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-emerald-500/20 bg-white/5 p-5"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-xs font-extrabold text-slate-950">
                {step.num}
              </span>
              <h3 className="mt-3 text-sm font-bold text-white">
                {step.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-emerald-500/20 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-emerald-100/80">
            Butuh panduan pendaftaran? Hubungi Tim Panitia:{" "}
            <Link
              href="/layanan"
              className="font-bold text-emerald-300 underline hover:text-emerald-200"
            >
              Helpdesk WhatsApp PPDB
            </Link>
          </p>
          <Link
            href="/ppdb"
            className="rounded-xl bg-emerald-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md transition hover:bg-emerald-400"
          >
            Mulai Pendaftaran Sekarang →
          </Link>
        </div>
      </div>
    </section>
  );
}
