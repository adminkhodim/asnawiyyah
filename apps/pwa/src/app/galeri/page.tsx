"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Images, Tag } from "lucide-react";

interface GaleriItem {
  id: string;
  judul: string;
  gambar: string;
  kategori: string;
  tag: string;
}

export default function GaleriPage() {
  const [items, setItems] = useState<GaleriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/galeri?limit=40`, {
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
              gambar: String(
                r.gambar_url || r.gambar || r.url || r.image || ""
              ).trim(),
              kategori: String(r.kategori || "Event Utama").trim(),
              tag: String(r.tag || r.label || r.peserta || "PPTQ Asnawiyyah").trim(),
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

  const categories = useMemo(() => {
    const uniq = Array.from(
      new Set(items.map((item) => item.kategori).filter(Boolean))
    );
    return ["Semua", ...uniq];
  }, [items]);

  const filtered = useMemo(() => {
    if (activeCategory === "Semua") return items;
    return items.filter((item) => item.kategori === activeCategory);
  }, [items, activeCategory]);

  return (
    <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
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
            Dokumentasi Pesantren
          </p>
          <h1 className="text-base font-bold text-slate-800">
            Galeri Foto &amp; Video PPTQ Asnawiyyah
          </h1>
        </div>
      </div>

      {categories.length > 1 && (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-2xl px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-[#0f5c35] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="aspect-video animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-center text-xs text-slate-500">
          Belum ada foto galeri yang dapat dimuat.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filtered.map((item) => {
            const hasImg = Boolean(item.gambar && !broken[item.id]);
            return (
              <div
                key={item.id}
                className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-100 shadow-sm"
              >
                {hasImg ? (
                  <img
                    src={item.gambar}
                    alt={item.judul}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBroken((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-purple-300">
                    <Images className="h-9 w-9" />
                  </div>
                )}
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3.5">
                  <span className="mb-1 self-start rounded-full bg-purple-600 px-2 py-0.5 text-[9px] font-extrabold uppercase text-white shadow-sm">
                    {item.kategori}
                  </span>
                  <h2 className="text-xs font-bold leading-snug text-white">
                    {item.judul}
                  </h2>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-emerald-200">
                    <Tag className="h-2.5 w-2.5" />
                    <span>{item.tag}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
            <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
            <span>Video Highlight Kegiatan</span>
          </h2>
          <a
            href="https://youtu.be/ZQZqPcAlrk0"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0f7a46] hover:underline"
          >
            <span>Buka di YouTube</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-3xl bg-black shadow-sm">
          <iframe
            src="https://www.youtube.com/embed/ZQZqPcAlrk0?rel=0"
            title="Video Dokumentasi PPTQ Asnawiyyah"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      </section>

      <section className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50 p-5 text-center">
        <h3 className="text-xs font-extrabold text-slate-800">
          Ikuti Media Sosial Resmi PPTQ Asnawiyyah
        </h3>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Dapatkan update dokumentasi foto &amp; video harian santri langsung
          dari official account kami:
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-rose-500 px-3.5 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-rose-600"
          >
            Instagram
          </a>
          <a
            href="https://youtube.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-red-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-red-700"
          >
            YouTube
          </a>
          <a
            href="https://facebook.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-blue-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-blue-700"
          >
            Facebook
          </a>
        </div>
      </section>
    </div>
  );
}
