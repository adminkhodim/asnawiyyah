"use client";

import { useEffect, useState } from "react";

interface SlideItem {
  id: string;
  tag: string;
  title: string;
  subtitle?: string;
  image?: string;
  url?: string;
}

const DEFAULT_SLIDES: SlideItem[] = [
  {
    id: "default-1",
    tag: "SELAMAT DATANG",
    title: "PPTQ Asnawiyyah",
    subtitle: "Pilangwetan, Kebonagung, Demak",
  },
  {
    id: "default-2",
    tag: "PSB 2027/2028",
    title: "Penerimaan Santri Baru",
    subtitle: "Informasi pendaftaran santri baru tersedia di psb.asnawiyyah.or.id",
    url: "https://psb.asnawiyyah.or.id",
  },
];

export function BannerCarousel() {
  const [slides, setSlides] = useState<SlideItem[]>(DEFAULT_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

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
          list.map((item: Record<string, unknown>, idx: number) => ({
            id: String(item.id || `slide-${idx}`),
            tag: String(item.kategori || item.tag || "INFO").toUpperCase(),
            title: String(item.judul || item.title || "Info Pesantren"),
            subtitle: String(item.deskripsi || item.subtitle || ""),
            image: String(item.gambar_url || item.gambar || item.image || "").trim(),
            url: String(item.link_url || item.url || "").trim(),
          }))
        );
        setActiveIndex(0);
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
  const hasValidImage = Boolean(current.image && !brokenImages[current.id]);

  const slideContent = (
    <div className="relative h-36 w-full overflow-hidden rounded-2xl bg-gradient-to-r from-[#0d3b23] via-[#114a2c] to-[#0a2e1b] shadow-sm">
      {hasValidImage && (
        <img
          src={current.image}
          alt={current.title}
          loading="lazy"
          onError={() =>
            setBrokenImages((prev) => ({ ...prev, [current.id]: true }))
          }
          className="h-full w-full object-cover"
        />
      )}
      <div
        className={`absolute inset-0 flex flex-col justify-end p-4 ${
          hasValidImage
            ? "bg-gradient-to-t from-black/75 via-black/25 to-transparent"
            : ""
        }`}
      >
        <span className="mb-1 inline-block w-fit rounded-full bg-amber-400/95 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-950">
          {current.tag}
        </span>
        <p className="line-clamp-1 text-sm font-extrabold text-white">
          {current.title}
        </p>
        {current.subtitle && (
          <p className="line-clamp-1 text-[11px] text-emerald-50/90">
            {current.subtitle}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <section aria-label="Banner Informasi" className="space-y-2">
      {current.url ? (
        <a
          href={current.url}
          target="_blank"
          rel="noreferrer"
          className="block"
        >
          {slideContent}
        </a>
      ) : (
        slideContent
      )}

      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIndex
                  ? "w-5 bg-emerald-600"
                  : "w-1.5 bg-slate-300 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
