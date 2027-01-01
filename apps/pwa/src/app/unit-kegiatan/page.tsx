"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

interface UnitItem {
  id: string;
  nama: string;
  deskripsi: string;
  jadwal: string;
}

export default function UnitKegiatanPage() {
  const [items, setItems] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/unit_kegiatan?limit=40`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => ({
              id: String(r.id || `unit-${idx}`),
              nama: String(r.nama || r.nama_unit || r.judul || "Unit Kegiatan"),
              deskripsi: String(r.deskripsi || r.keterangan || "").trim(),
              jadwal: String(r.jadwal || r.waktu || "").trim(),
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
    <div className="space-y-3.5">
      <SubpageHeader eyebrow="KEHIDUPAN SANTRI" title="Unit Kegiatan Santri" />

      <div className="rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-sm">
        <span className="inline-block rounded-full bg-[#facc15] px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-950">
          EKSTRAKURIKULER
        </span>
        <h2 className="mt-2 text-base font-extrabold">
          Pengembangan Bakat &amp; Minat Santri
        </h2>
        <p className="mt-1 text-[11px] text-emerald-100">
          Wadah organisasi, seni Islami, olahraga, dan keterampilan santri PPTQ
          Asnawiyyah.
        </p>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-18 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-6 text-center text-xs text-slate-500">
          Data unit kegiatan belum tersedia.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-xs"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Users className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-xs font-extrabold text-slate-900">
                  {item.nama}
                </h3>
                {item.jadwal && (
                  <p className="text-[10px] font-bold text-[#0f7a46]">
                    {item.jadwal}
                  </p>
                )}
                {item.deskripsi && (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    {item.deskripsi}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
