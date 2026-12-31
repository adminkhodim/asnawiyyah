"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Download,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { buildWaUrl, PSB_CONFIG } from "@/lib/psb-config";
import { ShareButton } from "@/components/ShareButton";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isOpen: boolean;
}

function calcTimeLeft(): TimeLeft {
  const target = new Date(PSB_CONFIG.waveStartIso).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isOpen: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isOpen: false };
}

export function HeroSection() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setTimeLeft(calcTimeLeft());
    });
    const id = setInterval(() => {
      setTimeLeft(calcTimeLeft());
    }, 1000);
    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(id);
    };
  }, []);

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
              Pilangwetan membuka pendaftaran santri baru mulai{" "}
              <strong>{PSB_CONFIG.waveStartLabel}</strong>{" "}
              <strong>{PSB_CONFIG.waveEndLabel.toLowerCase()}</strong>.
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

          {/* Right Info Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                    <CalendarDays className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold tracking-wider text-emerald-200 uppercase">
                      Jadwal Pendaftaran
                    </p>
                    <p className="text-base font-bold text-white">
                      {PSB_CONFIG.waveStartLabel} – Kuota Penuh
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-400/25 px-3 py-1 text-xs font-bold text-emerald-100">
                  {timeLeft?.isOpen ? "DIBUKA" : "SEGERA"}
                </span>
              </div>

              {timeLeft && !timeLeft.isOpen ? (
                <div className="mt-5">
                  <p className="mb-3 text-center text-sm font-semibold text-emerald-100">
                    Pembukaan pendaftaran dalam:
                  </p>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Hari", value: timeLeft.days },
                      { label: "Jam", value: timeLeft.hours },
                      { label: "Menit", value: timeLeft.minutes },
                      { label: "Detik", value: timeLeft.seconds },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="rounded-2xl border border-white/15 bg-black/20 px-2 py-3"
                      >
                        <span className="block text-2xl font-bold text-amber-300 tabular-nums">
                          {String(unit.value).padStart(2, "0")}
                        </span>
                        <span className="text-xs font-medium text-emerald-100/90">
                          {unit.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-emerald-300/30 bg-emerald-950/35 p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" />
                    <div>
                      <p className="text-base font-bold text-white">
                        Pendaftaran Sedang Dibuka
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-emerald-50/90">
                        Pendaftaran ditutup sewaktu-waktu apabila kuota santri
                        baru telah terpenuhi. Segera lengkapi formulir Anda.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-center">
                <div className="rounded-2xl bg-white/5 p-3">
                  <p className="font-serif text-xl font-bold text-white">
                    Sejak {PSB_CONFIG.establishedYear}
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-100/90">
                    Tradisi &amp; Sanad
                  </p>
                </div>
                <div className="rounded-2xl bg-white/5 p-3">
                  <p className="font-serif text-xl font-bold text-white">
                    4 Program
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-100/90">
                    Anak &amp; Dewasa
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
