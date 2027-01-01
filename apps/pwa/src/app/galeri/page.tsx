"use client";

import { useEffect, useState } from "react";
import { Images } from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";

interface GaleriItem {
  id: string;
  judul: string;
  gambar: string;
  kategori: string;
}

export default function GaleriPage() {
  const [items, setItems] = useState<GaleriItem[]>([]);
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

    fetch(`${sbUrl}/rest/v1/galeri?limit=30`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => ({
              id: String(r.id || `gal-${idx}`),
              judul: String(r.judul || r.caption || r.title || "Dokumentasi"),
              gambar: String(r.gambar_url || r.gambar || r.url || r.image || "").trim(),
              kategori: String(r.kategori || "Kegiatan").trim(),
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
      <SubpageHeader eyebrow="DOKUMENTASI" title="Galeri Pesantren" />

      {loading ? (
        <div className="grid grid-cols-2 gap-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-square animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-6 text-center text-xs text-slate-500">
          Belum ada foto galeri yang dapat dimuat.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {items.map((item) => {
            const hasImg = Boolean(item.gambar && !broken[item.id]);
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xs"
              >
                <div className="aspect-square w-full bg-slate-100">
                  {hasImg ? (
                    <img
                      src={item.gambar}
                      alt={item.judul}
                      loading="lazy"
                      onError={() =>
                        setBroken((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-purple-400">
                      <Images className="h-7 w-7" />
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <span className="inline-block rounded-full bg-purple-50 px-1.5 py-0.5 text-[8px] font-extrabold text-purple-600">
                    {item.kategori}
                  </span>
                  <p className="mt-1 line-clamp-2 text-[11px] font-bold leading-snug text-slate-800">
                    {item.judul}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
