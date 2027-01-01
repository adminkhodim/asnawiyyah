"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar } from "lucide-react";

interface UksItem {
  id: string;
  nama: string;
  kategori?: string;
  jadwal?: string;
  deskripsi?: string;
  gambar?: string;
}

export default function UksPage() {
  const [items, setItems] = useState<UksItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/unit_kegiatan?status=eq.Aktif&order=urutan.asc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!Array.isArray(data)) return;
        setItems(
          data.map((item: Record<string, unknown>, idx: number) => ({
            id: String(item.id || idx),
            nama: String(item.nama || item.judul || "Unit Kegiatan"),
            kategori: String(item.kategori || item.divisi || "UNIT KEGIATAN").toUpperCase(),
            jadwal: String(item.jadwal || item.waktu || ""),
            deskripsi: String(item.deskripsi || ""),
            gambar: String(item.gambar_url || item.gambar || item.image || ""),
          }))
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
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
            PENGEMBANGAN BAKAT &amp; MINAT
          </p>
          <h1 className="text-xl font-extrabold text-slate-900">
            Unit Kegiatan Pesantren
          </h1>
        </div>
      </div>

      {/* Banner Hijau Tua */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0a4a2e] to-[#0f6840] p-6 text-white shadow-sm sm:p-8">
        <h2 className="text-lg font-extrabold">
          Wadah Kreativitas &amp; Potensi Santri
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
          Unit kegiatan santri PPTQ Asnawiyyah untuk mengasah kemampuan diri,
          seni, literasi, dan media keislaman.
        </p>
      </div>

      {/* List Kartu Horizontal */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat unit kegiatan...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Belum ada unit kegiatan aktif (pastikan RLS tabel{" "}
          <code className="font-mono text-xs">unit_kegiatan</code> mengizinkan
          baca publik di Supabase).
        </div>
      ) : (
        <div className="space-y-5">
          {items.map((item, idx) => {
            const imageRight = idx % 2 === 1;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6"
              >
                {/* Gambar */}
                <div
                  className={`h-44 w-full shrink-0 overflow-hidden rounded-2xl bg-emerald-950 sm:h-40 sm:w-56 ${
                    imageRight ? "sm:order-2" : "sm:order-1"
                  }`}
                >
                  {item.gambar && (
                    <img
                      src={item.gambar}
                      alt={item.nama}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                {/* Konten */}
                <div
                  className={`flex-1 space-y-2 ${
                    imageRight ? "sm:order-1" : "sm:order-2"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-[10px] font-extrabold tracking-wider text-amber-800 uppercase">
                      {item.kategori}
                    </span>
                    {item.jadwal && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{item.jadwal}</span>
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {item.nama}
                  </h3>
                  {item.deskripsi && (
                    <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
