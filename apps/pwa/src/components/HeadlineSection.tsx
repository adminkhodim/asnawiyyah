"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Eye, Newspaper } from "lucide-react";

interface HeadlineItem {
  id: string;
  routeKey: string;
  judul: string;
  kategori: string;
  gambar: string;
  views: number;
}

const BADGE_COLORS: Record<string, string> = {
  KEGIATAN: "bg-[#0f7a46] text-white",
  ARTIKEL: "bg-[#0d9488] text-white",
  SOSIAL: "bg-[#0284c7] text-white",
  PRESTASI: "bg-[#d97706] text-white",
};

export function HeadlineSection() {
  const [items, setItems] = useState<HeadlineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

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
        if (!mounted) return;
        if (Array.isArray(list) && list.length > 0) {
          setItems(
            list.map((item: Record<string, unknown>, idx: number) => {
              const realId =
                item.id !== undefined && item.id !== null ? String(item.id) : "";
              const slug = item.slug ? String(item.slug).trim() : "";
              return {
                id: realId || slug || `berita-${idx}`,
                routeKey: slug || realId,
                judul: String(item.judul || item.title || "Berita Pesantren"),
                kategori: String(item.kategori || "Kegiatan").toUpperCase(),
                gambar: String(
                  item.gambar_url || item.gambar || item.image || ""
                ).trim(),
                views: Number(item.views || 0),
              };
            })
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
    <section className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <span className="h-4 w-1 rounded-full bg-amber-500" />
          <span>Headline</span>
        </h2>
        <Link
          href="/berita"
          className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-400 transition hover:text-[#0f7a46]"
        >
          <span>Lihat Semua</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-2xl bg-white shadow-xs"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-4 text-xs text-slate-500 shadow-xs">
          Belum ada berita yang dimuat.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const hasImg = Boolean(item.gambar && !brokenImages[item.id]);
            const badgeCls =
              BADGE_COLORS[item.kategori] || "bg-[#0f7a46] text-white";
            return (
              <Link
                key={item.id}
                href={`/berita/${encodeURIComponent(item.routeKey || item.id)}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/60 bg-white p-3 shadow-xs transition hover:border-emerald-200"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 text-[9px] font-extrabold">
                    <span className={`rounded-full px-2 py-0.5 ${badgeCls}`}>
                      {item.kategori}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-400">
                      <Eye className="h-3 w-3" />
                      {item.views}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[12px] font-extrabold leading-snug text-slate-800">
                    {item.judul}
                  </p>
                </div>
                {hasImg ? (
                  <img
                    src={item.gambar}
                    alt={item.judul}
                    loading="lazy"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="h-[68px] w-[76px] shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-[68px] w-[76px] shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Newspaper className="h-5 w-5" />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
