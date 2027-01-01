"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Users } from "lucide-react";

interface UnitItem {
  id: string;
  nama: string;
  kategori: string;
  jadwal: string;
  deskripsi: string;
  gambar: string;
}

export default function UnitKegiatanPage() {
  const [items, setItems] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/unit_kegiatan?status=eq.Aktif&order=urutan.asc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => ({
              id: String(r.id || `unit-${idx}`),
              nama: String(r.nama || r.judul || "Unit Kegiatan"),
              kategori: String(r.kategori || r.divisi || "UNIT KEGIATAN").toUpperCase(),
              jadwal: String(r.jadwal || r.waktu || "").trim(),
              deskripsi: String(r.deskripsi || r.keterangan || "").trim(),
              gambar: String(r.gambar_url || r.gambar || r.image || "").trim(),
            }))
          );
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
        <Link
          href="/"
          aria-label="Kembali"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="min-w-0 leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f7a46]">
            Pengembangan Bakat &amp; Minat
          </p>
          <h1 className="text-base font-bold text-slate-800">
            Unit Kegiatan Pesantren
          </h1>
        </div>
      </div>

      <section className="space-y-1 rounded-3xl bg-gradient-to-r from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-5 text-white shadow-md">
        <h2 className="text-sm font-bold text-amber-300">
          Wadah Kreativitas &amp; Potensi Santri
        </h2>
        <p className="text-xs leading-relaxed text-emerald-100">
          Unit kegiatan santri PPTQ Asnawiyyah untuk mengasah kemampuan diri,
          seni, literasi, dan media keislaman.
        </p>
      </section>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-3xl bg-slate-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-center text-xs text-slate-500">
          Data unit kegiatan belum tersedia.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const hasImg = Boolean(item.gambar && !broken[item.id]);
            return (
              <article
                key={item.id}
                className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50 p-4"
              >
                <div className="h-36 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {hasImg ? (
                    <img
                      src={item.gambar}
                      alt={item.nama}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBroken((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-emerald-300">
                      <Users className="h-8 w-8" />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-800">
                      {item.kategori}
                    </span>
                    {item.jadwal && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                        <CalendarCheck className="h-3 w-3" />
                        <span>{item.jadwal}</span>
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">
                    {item.nama}
                  </h3>
                  {item.deskripsi && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
