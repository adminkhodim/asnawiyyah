"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileSignature,
  MessageCircle,
  Play,
  ScrollText,
  Sparkles,
  X,
} from "lucide-react";
import { PROGRAMS_DETAIL } from "@/data/programs-data";

const HIGHLIGHT_ICONS = [
  { Icon: BookOpen, bg: "bg-emerald-100 text-[#0f7a46]" },
  { Icon: ScrollText, bg: "bg-amber-100 text-amber-800" },
  { Icon: Sparkles, bg: "bg-emerald-100 text-emerald-800" },
] as const;

export default function ProgramDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const data = PROGRAMS_DETAIL[slug];

  const [playVideo, setPlayVideo] = useState(false);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [brokenImg, setBrokenImg] = useState<Record<string, boolean>>({});

  if (!data) {
    return (
      <div className="space-y-3 rounded-3xl border border-slate-100 bg-white p-5 text-center shadow-sm">
        <p className="text-xs font-bold text-slate-600">
          Program tidak ditemukan.
        </p>
        <Link
          href="/program"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f5c35] px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Program Pilihan</span>
        </Link>
      </div>
    );
  }

  const activePhoto = data.gallery[galleryIdx] || data.gallery[0];
  const ytThumb =
    data.youtubeThumb || `https://i.ytimg.com/vi/${data.youtubeId}/hqdefault.jpg`;

  return (
    <div className="space-y-6 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
        <Link
          href="/program"
          aria-label="Kembali"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <p
          className={`text-[11px] font-extrabold uppercase tracking-wider ${data.eyebrowClass}`}
        >
          Program Unggulan
        </p>
      </div>

      <section
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-r p-5 text-white shadow-md ${data.heroGradient}`}
      >
        <span
          className={`inline-block rounded-full px-3 py-1 text-[9px] font-extrabold uppercase tracking-wider ${data.badgeClass}`}
        >
          {data.badgeText}
        </span>
        <h1 className="mt-3 text-xl font-extrabold leading-snug">
          {data.title}
        </h1>
        <p className="mt-1.5 text-xs font-semibold italic leading-relaxed text-amber-300">
          {data.subtitle}
        </p>
      </section>

      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
        {data.intro}
      </div>

      <section className="space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Video Profil Kegiatan</span>
        </h2>
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-sm">
          {playVideo ? (
            <iframe
              src={`https://www.youtube.com/embed/${data.youtubeId}?autoplay=1&rel=0`}
              title={data.youtubeTitle}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlayVideo(true)}
              aria-label={`Putar video ${data.youtubeTitle}`}
              className="group relative h-full w-full"
            >
              <img
                src={ytThumb}
                alt={data.youtubeTitle}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
              />
              <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition group-hover:scale-105">
                <Play className="ml-0.5 h-5 w-5 fill-white" />
              </span>
            </button>
          )}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Keunggulan &amp; Metode Pembelajaran</span>
        </h2>
        <div className="space-y-2.5">
          {data.highlights.map((h, i) => {
            const { Icon, bg } = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length];
            return (
              <div
                key={h.title}
                className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900">
                    {h.title}
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                    {h.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 rounded-3xl bg-emerald-700 p-4 text-white">
        <h2 className="text-sm font-extrabold">Target Output Santri</h2>
        <div className="space-y-2">
          {data.outputs.map((out) => (
            <div
              key={out}
              className="flex items-start gap-2.5 rounded-xl bg-white/10 p-2.5 text-[11px] leading-snug"
            >
              <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>{out}</span>
            </div>
          ))}
        </div>
      </section>

      {activePhoto && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
              <span>Galeri Dokumentasi</span>
            </h2>
            <span className="rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-bold text-[#0f7a46]">
              {data.gallery.length} Foto Tersedia
            </span>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-900">
            {!brokenImg[activePhoto.url] && (
              <img
                src={activePhoto.url}
                alt={activePhoto.caption}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenImg((p) => ({ ...p, [activePhoto.url]: true }))
                }
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-6 text-[11px] font-semibold text-white">
              <span className="line-clamp-1">{activePhoto.caption}</span>
              <span className="shrink-0 rounded-full bg-black/50 px-2 py-0.5 text-[10px]">
                {galleryIdx + 1} / {data.gallery.length}
              </span>
            </div>
            {data.gallery.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={() =>
                    setGalleryIdx(
                      (i) => (i - 1 + data.gallery.length) % data.gallery.length
                    )
                  }
                  className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Foto selanjutnya"
                  onClick={() =>
                    setGalleryIdx((i) => (i + 1) % data.gallery.length)
                  }
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {data.gallery.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {data.gallery.map((g, i) => (
                <button
                  key={g.url}
                  type="button"
                  onClick={() => setGalleryIdx(i)}
                  className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    i === galleryIdx
                      ? "border-[#0f7a46]"
                      : "border-transparent opacity-60"
                  }`}
                >
                  <img
                    src={g.url}
                    alt={g.caption}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Fasilitas Santri</span>
        </h2>
        <div className="grid grid-cols-1 gap-2">
          {data.facilities.map((fac) => (
            <div
              key={fac}
              className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700"
            >
              <Check className="h-4 w-4 shrink-0 text-[#0f7a46]" />
              <span>{fac}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
        <h2 className="text-sm font-extrabold text-slate-900">
          Prosedur Pendaftaran
        </h2>
        <div className="space-y-2">
          {data.procedures.map((step) => (
            <div
              key={step}
              className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-700"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f7a46]" />
              <span>{step}</span>
            </div>
          ))}
        </div>
        {data.procedureImage && !brokenImg[data.procedureImage] && (
          <img
            src={data.procedureImage}
            alt="Prosedur PPDB"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() =>
              setBrokenImg((p) => ({
                ...p,
                [data.procedureImage as string]: true,
              }))
            }
            className="w-full rounded-xl border border-slate-200 object-cover"
          />
        )}
      </section>

      <section className="space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Persyaratan Pendaftaran</span>
        </h2>
        <div className="space-y-2">
          {data.requirements.map((req) => (
            <div
              key={req.title}
              className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Copy className="h-3.5 w-3.5" />
              </span>
              <div>
                <h3 className="text-xs font-extrabold text-slate-900">
                  {req.title}
                </h3>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  {req.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Biaya Pendidikan</span>
        </h2>
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-extrabold text-slate-500">
              Biaya Pendaftaran
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {data.registrationFee.price}
            </p>
            <p className="text-[11px] text-slate-500">
              {data.registrationFee.note}
            </p>
            {data.registrationFee.included && (
              <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                {data.registrationFee.included.map((inc) => (
                  <li
                    key={inc}
                    className="flex items-start gap-2 text-[11px] text-slate-700"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-extrabold text-slate-500">
              Biaya Syahriyah (Bulanan)
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {data.monthlyFee.price}
            </p>
            <p className="text-[11px] text-slate-500">{data.monthlyFee.note}</p>
            {(data.monthlyFee.included || data.monthlyFee.excluded) && (
              <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                {data.monthlyFee.included?.map((inc) => (
                  <li
                    key={inc}
                    className="flex items-start gap-2 text-[11px] text-slate-700"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{inc}</span>
                  </li>
                ))}
                {data.monthlyFee.excluded?.map((exc) => (
                  <li
                    key={exc}
                    className="flex items-start gap-2 text-[11px] text-slate-400 line-through"
                  >
                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span>{exc}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section
        className={`rounded-3xl bg-gradient-to-r p-5 text-center text-white shadow-md ${data.heroGradient}`}
      >
        <h2 className="text-base font-extrabold leading-snug">
          {data.ctaTitle}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/90">
          {data.ctaText}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Link
            href="/psb"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-emerald-950 transition hover:bg-amber-300"
          >
            <FileSignature className="h-4 w-4" />
            <span>Daftar Sekarang ke Form PPDB</span>
          </Link>
          <a
            href={data.waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{data.waLabel}</span>
          </a>
        </div>
      </section>
    </div>
  );
}
