"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Newspaper } from "lucide-react";

interface HeadlineItem {
  id: string;
  routeKey: string;
  judul: string;
  kategori: string;
  gambar: string;
  views: number;
  tanggal: string;
}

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
              const rawDate = String(item.tanggal || item.created_at || "");
              const parsed = rawDate ? new Date(rawDate) : null;
              const tanggal =
                parsed && !Number.isNaN(parsed.getTime())
                  ? parsed.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "";
              const realId = item.id !== undefined && item.id !== null ? String(item.id) : "";
              const slug = item.slug ? String(item.slug).trim() : "";
              return {
                id: realId || slug || `berita-${idx}`,
                routeKey: slug || realId,
                judul: String(item.judul || item.title || "Berita Pesantren"),
                kategori: String(item.kategori || "Kegiatan"),
                gambar: String(item.gambar_url || item.gambar || item.image || "").trim(),
                views: Number(item.views || 0),
                tanggal,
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
    <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-slate-900">Headline</h2>
        <Link
          href="/berita"
          className="text-xs font-bold text-emerald-700 hover:underline"
        >
          Lihat Semua
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs leading-relaxed text-slate-500">
          Hubungkan <code className="rounded bg-slate-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          dan <code className="rounded bg-slate-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          di <code className="rounded bg-slate-100 px-1">apps/pwa/.env.local</code> untuk menampilkan berita terbaru.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const hasImg = Boolean(item.gambar && !brokenImages[item.id]);
            return (
              <Link
                key={item.id}
                href={`/berita/${encodeURIComponent(item.routeKey || item.id)}`}
                className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                      {item.kategori}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-slate-400">
                      <Eye className="h-3 w-3" />
                      {item.views}
                    </span>
                    {item.tanggal && (
                      <span className="text-slate-400">{item.tanggal}</span>
                    )}
                  </div>
                  <p className="line-clamp-2 text-xs font-bold leading-snug text-slate-800">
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
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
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
