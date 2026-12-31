"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import {
  buildWaUrl,
  PSB_CONFIG,
  type ProgramItem,
} from "@/lib/psb-config";
import { ShareButton } from "@/components/ShareButton";

export function HeroSection({ programs }: { programs: ProgramItem[] }) {
  // Prioritaskan program yang memiliki gambar sampul
  const slides =
    programs.filter((p) => Boolean(p.image)).length > 0
      ? programs.filter((p) => Boolean(p.image))
      : programs;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(id);
  }, [slides.length]);

  const current = slides[activeIndex] || slides[0];

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  const waAskUrl = buildWaUrl(
    `Assalamu'alaikum Admin PSB PPTQ Asnawiyyah, saya ingin bertanya mengenai Penerimaan Santri Baru TA ${PSB_CONFIG.academicYear}.`
  );

  return (
    <section
      id="beranda"
      className="relative overflow-hidden bg-gradient-to-br from-[#062b1c] via-[#064e3b] to-[#047857] text-white"
    >
      <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-emerald-300/15 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="space-y-5 lg:col-span-7">
            <p
              className="text-xl text-amber-300 sm:text-2xl"
              style={{ fontFamily: "var(--font-arabic), serif" }}
              dir="rtl"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/15 px-4 py-1.5 text-sm font-semibold text-amber-200">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>PSB TA {PSB_CONFIG.academicYear}</span>
            </div>

            <h1 className="font-serif text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
              Penerimaan Santri Baru{" "}
              <span className="text-amber-300">{PSB_CONFIG.academicYear}</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-emerald-50/95 sm:text-lg">
              Pondok Pesantren Tahfidzul Qur&apos;an (PPTQ) Asnawiyyah
              Pilangwetan membuka pendaftaran santri baru{" "}
              <strong>{PSB_CONFIG.quotaLabel.toLowerCase()}</strong>.
              Memadukan hafalan Al-Qur&apos;an bersanad, kitab kuning, dan
              pendidikan formal unggulan.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={PSB_CONFIG.ppdbUrl}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-amber-950/25 transition hover:bg-amber-400"
              >
                <span>Daftar Online Sekarang</span>
                <ArrowRight className="h-5 w-5" />
              </a>

              <a
                href={PSB_CONFIG.brosurPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-base font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <Download className="h-5 w-5" />
                <span>Unduh Brosur PDF</span>
              </a>

              <ShareButton variant="glass" />

              <a
                href={waAskUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-emerald-50 underline-offset-4 transition hover:text-amber-300 hover:underline"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Tanya Panitia via WA</span>
              </a>
            </div>
          </div>

          {/* Right Foto Slider dari Sampul Program Pilihan */}
          <div className="lg:col-span-5">
            {current && (
              <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/10 shadow-2xl backdrop-blur-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-emerald-950 to-emerald-800">
                  {current.image && (
                    <img
                      key={current.id}
                      src={current.image}
                      alt={current.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-opacity duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#062b1c]/95 via-[#062b1c]/25 to-transparent" />

                  <span
                    className={`absolute top-3.5 left-3.5 rounded-full px-3.5 py-1 text-xs font-bold shadow-sm ${current.badgeClass}`}
                  >
                    {current.badge}
                  </span>

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Program sebelumnya"
                        className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/65"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Program berikutnya"
                        className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/65"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}

                  <div className="absolute right-0 bottom-0 left-0 p-5">
                    <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
                      Sampul Program • {current.audience}
                    </p>
                    <p className="mt-1 font-serif text-xl leading-snug font-bold text-white">
                      {current.title}
                    </p>
                  </div>
                </div>

                {slides.length > 1 && (
                  <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      {slides.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`Tampilkan ${s.title}`}
                          className={`h-2.5 rounded-full transition-all ${
                            idx === activeIndex
                              ? "w-7 bg-amber-400"
                              : "w-2.5 bg-white/35 hover:bg-white/60"
                          }`}
                        />
                      ))}
                    </div>
                    <a
                      href="#program"
                      className="text-sm font-bold text-amber-300 transition hover:text-amber-200"
                    >
                      Lihat Program →
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
