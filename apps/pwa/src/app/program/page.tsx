"use client";

import { useEffect, useState } from "react";
import { Layers, ExternalLink } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

interface ProgramItem {
  id: string;
  nama: string;
  deskripsi: string;
  kategori: string;
}

const DEFAULT_PROGRAMS: ProgramItem[] = [
  {
    id: "tahfidz-quran",
    nama: "Program Tahfidzul Qur'an",
    kategori: "UTAMA",
    deskripsi: "Hafalan Al-Qur'an 30 Juz bersanad dengan bimbingan musyrif/ah.",
  },
  {
    id: "madrasah-diniyah",
    nama: "Madrasah Diniyah Takmiliyah",
    kategori: "KITAB KUNING",
    deskripsi: "Kajian fiqih, nahwu, shorof, akidah, dan akhlak salafiyah.",
  },
  {
    id: "sd-islam-unggulan",
    nama: "SD Islam Unggulan Asnawiyyah",
    kategori: "FORMAL",
    deskripsi: "Pendidikan dasar terpadu berbasis karakter Qur'ani.",
  },
];

export default function ProgramPage() {
  const [items, setItems] = useState<ProgramItem[]>(DEFAULT_PROGRAMS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/program?order=urutan.asc&limit=30`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list) && list.length > 0) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => ({
              id: String(r.id || r.slug || `prog-${idx}`),
              nama: String(r.nama || r.judul || r.title || "Program Pesantren"),
              deskripsi: String(r.deskripsi || r.ringkasan || "").replace(/<[^>]+>/g, "").trim(),
              kategori: String(r.kategori || r.jenjang || "PROGRAM").toUpperCase(),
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
      <SubpageHeader eyebrow="PENDIDIKAN" title="Program Pilihan" />

      <div className="rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-sm">
        <span className="inline-block rounded-full bg-[#facc15] px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-950">
          UNGGULAN
        </span>
        <h2 className="mt-2 text-base font-extrabold">
          Jalur Pendidikan PPTQ Asnawiyyah
        </h2>
        <p className="mt-1 text-[11px] text-emerald-100">
          Memadukan Tahfidzul Qur&apos;an, kajian kitab kuning, dan pendidikan
          formal berkarakter.
        </p>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Layers className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-block rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-extrabold text-[#0f7a46]">
                    {item.kategori}
                  </span>
                  <h3 className="text-xs font-extrabold text-slate-900">
                    {item.nama}
                  </h3>
                  {item.deskripsi && (
                    <p className="line-clamp-3 text-[11px] leading-relaxed text-slate-500">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <a
        href="https://www.asnawiyyah.or.id/pendidikan/semua-program-pilihan"
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#0f5c35] shadow-xs"
      >
        <span>Lihat Detail Lengkap di Web</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
