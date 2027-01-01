"use client";

import { useEffect, useState } from "react";

export interface HeroSlide {
  id: string;
  tag: string;
  title: string;
  subtitle?: string;
  image?: string;
  url?: string;
}

const DEFAULT_SLIDES: HeroSlide[] = [
  {
    id: "slide-1",
    tag: "INFO",
    title: "Selamat Datang",
    subtitle: "SELAMAT DATANG DI OFFICIAL WEBSITE PPTQ ASNAWIYYAH",
  },
  {
    id: "slide-2",
    tag: "INFO",
    title: "Comingsoon",
    subtitle: "MENUJU PERINGATAN 45 TAHUN PPTQ ASNAWIYYAH • 5 DESEMBER 1981 - 2026",
  },
];

export function BannerSlider() {
  const [slides, setSlides] = useState<HeroSlide[]>(DEFAULT_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(`${sbUrl}/rest/v1/banner?status=eq.Aktif&order=urutan.asc`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted || !Array.isArray(list) || list.length === 0) return;
        setSlides(
          list.map((item: Record<string, string>, idx: number) => ({
            id: String(item.id || `slide-${idx}`),
            tag: item.kategori || item.tag || "INFO",
            title: item.judul || item.title || "Info Pesantren",
            subtitle: item.deskripsi || item.subtitle || "",
            image: item.gambar_url || item.gambar || item.image || "",
            url: item.link_url || item.url || "",
          }))
        );
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[activeIndex] || slides[0];

  return (
    <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative aspect-[3/1] w-full overflow-hidden rounded-3xl bg-gradient-to-r from-[#0d3b23] via-[#114a2c] to-[#0a2e1b] shadow-md">
        {current.image ? (
          <img
            src={current.image}
            alt={current.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-r from-slate-200 via-slate-100 to-slate-300 px-6 text-center">
            <p className="text-sm font-bold text-emerald-700 sm:text-lg">
              {current.subtitle || current.title}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {current.title}
            </h2>
            <span className="mt-3 inline-block rounded-full bg-emerald-700 px-5 py-1.5 text-xs font-bold text-white">
              www.asnawiyyah.or.id
            </span>
          </div>
        )}

        {/* Overlay Gradient & Info Badge di Kiri Bawah */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <div className="absolute bottom-4 left-5 z-10 space-y-1 text-white">
          <span className="inline-block rounded-md bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            {current.tag}
          </span>
          <p className="text-sm font-bold drop-shadow sm:text-base">
            {current.title}
          </p>
        </div>
      </div>

      {/* Dots Indicator */}
      <div className="flex items-center justify-center gap-2 pt-3 pb-1">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Slide ${idx + 1}`}
            onClick={() => setActiveIndex(idx)}
            className={`h-2.5 rounded-full transition-all ${
              idx === activeIndex
                ? "w-6 bg-emerald-700"
                : "w-2.5 bg-slate-300 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
