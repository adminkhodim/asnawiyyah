"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Newspaper, Search } from "lucide-react";

interface BeritaItem {
  id: string;
  routeKey: string;
  judul: string;
  kategori: string;
  ringkasan: string;
  gambar: string;
  views: number;
  tanggal: string;
}

export default function BeritaPage() {
  const [items, setItems] = useState<BeritaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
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
      `${sbUrl}/rest/v1/berita?status=eq.Publish&order=created_at.desc&limit=50`,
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
        if (Array.isArray(list)) {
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
              const rawBody = String(
                item.ringkasan || item.isi || item.konten || ""
              )
                .replace(/<[^>]+>/g, " ")
                .replace(/\s+/g, " ")
                .trim();

              const realId = item.id !== undefined && item.id !== null ? String(item.id) : "";
              const slug = item.slug ? String(item.slug).trim() : "";
              return {
                id: realId || slug || `berita-${idx}`,
                routeKey: slug || realId,
                judul: String(item.judul || item.title || "Berita Pesantren"),
                kategori: String(item.kategori || "Kegiatan").trim(),
                ringkasan:
                  rawBody.length > 100 ? `${rawBody.slice(0, 100)}...` : rawBody,
                gambar: String(
                  item.gambar_url || item.gambar || item.image || ""
                ).trim(),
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

  const categories = useMemo(() => {
    const uniq = Array.from(
      new Set(items.map((item) => item.kategori).filter(Boolean))
    );
    return ["Semua", ...uniq];
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = category === "Semua" || item.kategori === category;
      const matchQuery =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        item.ringkasan.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [items, category, query]);

  return (
    <div className="space-y-3.5">
      <div>
        <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
          Berita &amp; Informasi
        </h1>
        <p className="text-xs text-slate-500">
          Kabar terbaru kegiatan &amp; pengumuman PPTQ Asnawiyyah.
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari berita atau kegiatan..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500"
        />
      </div>

      {categories.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = cat === category;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-200"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-xs text-slate-500 shadow-xs">
          {items.length === 0
            ? "Belum ada berita yang dapat dimuat."
            : "Tidak ada berita yang cocok dengan pencarian atau filter ini."}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const hasImg = Boolean(item.gambar && !brokenImages[item.id]);
            return (
              <Link
                key={item.id}
                href={`/berita/${encodeURIComponent(item.routeKey || item.id)}`}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs transition hover:border-emerald-200"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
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
                  <h2 className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900">
                    {item.judul}
                  </h2>
                  {item.ringkasan && (
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                      {item.ringkasan}
                    </p>
                  )}
                </div>
                {hasImg ? (
                  <img
                    src={item.gambar}
                    alt={item.judul}
                    loading="lazy"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="h-16 w-16 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Newspaper className="h-5 w-5" />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
