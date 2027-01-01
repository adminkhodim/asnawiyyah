"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MessageCircle,
  X,
} from "lucide-react";

interface DetailJson {
  tagline?: string;
  summary?: string;
  video?: string;
  videoTitle?: string;
  keunggulan?: { title: string; desc: string }[];
  targetOutput?: string[];
  fasilitas?: { text: string }[];
  gallery?: { image: string; caption?: string }[];
  prosedur?: { items?: string[]; image?: string; imageAlt?: string };
  persyaratan?: { title: string; desc: string }[];
  biaya?: {
    pendaftaran?: { nominal?: string; note?: string; items?: string[] };
    syahriyah?: {
      nominal?: string;
      note?: string;
      items?: string[];
      excludedItems?: string[];
    };
  };
  cta?: {
    title?: string;
    description?: string;
    waLink?: string;
    waText?: string;
  };
}

interface ProgramDetail {
  id: string;
  name: string;
  badge: string;
  description: string;
  image?: string;
  detail?: DetailJson;
}

function getYoutubeId(url?: string): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/))([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

function ProgramDetailContent() {
  const params = useParams<{ slug: string }>();
  const rawSlug = params?.slug || "";
  const slug = rawSlug === "sd-islam-unggulan" ? "sd-islam" : rawSlug;
  const [program, setProgram] = useState<ProgramDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [galleryIdx, setGalleryIdx] = useState(0);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey || !slug) {
      setLoading(false);
      return;
    }

    fetch(
      `${sbUrl}/rest/v1/programs?id=eq.${encodeURIComponent(slug)}&status=eq.published`,
      {
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
        },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          const item = rows[0];
          let detail: DetailJson | undefined;
          if (item.detail_json && typeof item.detail_json === "object") {
            detail = item.detail_json as DetailJson;
          } else if (typeof item.detail_json === "string") {
            try {
              detail = JSON.parse(item.detail_json) as DetailJson;
            } catch {
              detail = undefined;
            }
          }

          setProgram({
            id: item.id,
            name: item.name,
            badge: item.badge || "Program",
            description: item.description || "",
            image: item.image || "",
            detail,
          });
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
        Memuat detail program...
      </div>
    );
  }

  if (!program) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Program tidak ditemukan
        </h1>
        <Link
          href="/pendidikan/semua-program-pilihan"
          className="inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white"
        >
          Kembali ke Semua Program
        </Link>
      </div>
    );
  }

  const d = program.detail || {};
  const ytId = getYoutubeId(d.video);
  const gallery = d.gallery || [];
  const activeSlide = gallery[galleryIdx] || gallery[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/pendidikan/semua-program-pilihan"
          className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-slate-600 uppercase hover:text-emerald-700"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white shadow-2xs">
            <ArrowLeft className="h-3.5 w-3.5" />
          </span>
          <span>PROGRAM UNGGULAN</span>
        </Link>
        <Link
          href="/ppdb"
          className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
        >
          Daftar PPDB →
        </Link>
      </div>

      {/* Hero Banner Biru-Teal */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1d3b96] via-[#175296] to-[#0c6966] p-8 text-white shadow-md sm:p-10">
        <span className="inline-block rounded-full bg-blue-500/40 px-3.5 py-1 text-[10px] font-bold tracking-wider text-blue-100 uppercase">
          {program.badge}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">
          {program.name}
        </h1>
        {d.tagline && (
          <p className="mt-2 max-w-3xl text-xs italic text-blue-100/90 sm:text-sm">
            {d.tagline}
          </p>
        )}
      </div>

      {/* Summary Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-xs">
        {d.summary || program.description}
      </div>

      {/* Video Profil Kegiatan */}
      {ytId && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-emerald-600" />
            <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
              VIDEO PROFIL KEGIATAN
            </h2>
          </div>
          <div className="relative aspect-video overflow-hidden rounded-3xl bg-slate-950 shadow-md">
            <iframe
              src={`https://www.youtube.com/embed/${ytId}`}
              title={d.videoTitle || program.name}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </section>
      )}

      {/* Keunggulan & Metode Pembelajaran */}
      {d.keunggulan && d.keunggulan.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-emerald-600" />
            <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
              KEUNGGULAN &amp; METODE PEMBELAJARAN
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {d.keunggulan.map((k) => (
              <div
                key={k.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <BookOpen className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900">
                  {k.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {k.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Target Output Santri (Kartu Hijau Tua) */}
      {d.targetOutput && d.targetOutput.length > 0 && (
        <section className="rounded-3xl bg-[#0b5a38] p-6 text-white shadow-md sm:p-8">
          <h2 className="text-center text-base font-extrabold sm:text-lg">
            Target Output Santri
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
            {d.targetOutput.map((t) => (
              <div
                key={t}
                className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-xs font-medium text-emerald-50"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-400 text-slate-950">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Galeri Dokumentasi Kegiatan (Slider + Thumbnails) */}
      {gallery.length > 0 && activeSlide && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-emerald-600" />
              <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                GALERI DOKUMENTASI KEGIATAN
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              {gallery.length} Foto Tersedia
            </span>
          </div>

          <div className="relative h-72 overflow-hidden rounded-3xl bg-slate-900 shadow-md sm:h-[420px]">
            <img
              src={activeSlide.image}
              alt={activeSlide.caption || program.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute top-4 right-4 rounded-lg bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white">
              {galleryIdx + 1} / {gallery.length}
            </span>
            {activeSlide.caption && (
              <p className="absolute bottom-4 left-5 text-xs font-bold text-white drop-shadow sm:text-sm">
                {activeSlide.caption}
              </p>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setGalleryIdx(
                      (prev) => (prev - 1 + gallery.length) % gallery.length
                    )
                  }
                  aria-label="Sebelumnya"
                  className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/70"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGalleryIdx((prev) => (prev + 1) % gallery.length)
                  }
                  aria-label="Berikutnya"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/70"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {gallery.map((g, idx) => (
                <button
                  key={`${g.image}-${idx}`}
                  type="button"
                  onClick={() => setGalleryIdx(idx)}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    idx === galleryIdx
                      ? "border-emerald-600 ring-2 ring-emerald-200"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={g.image}
                    alt={g.caption || `Foto ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Fasilitas Santri */}
      {d.fasilitas && d.fasilitas.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-emerald-600" />
            <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
              FASILITAS SANTRI
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {d.fasilitas.map((f) => (
              <div
                key={f.text}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-xs font-bold text-slate-800 shadow-xs"
              >
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Prosedur Pendaftaran */}
      {d.prosedur?.items && d.prosedur.items.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-center text-base font-extrabold text-slate-900">
            Prosedur Pendaftaran
          </h2>
          <div className="mt-6 grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <ul className="space-y-3 text-xs text-slate-700 md:col-span-6">
              {d.prosedur.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {d.prosedur.image && (
              <div className="overflow-hidden rounded-2xl md:col-span-6">
                <img
                  src={d.prosedur.image}
                  alt={d.prosedur.imageAlt || "Prosedur Pendaftaran"}
                  referrerPolicy="no-referrer"
                  className="h-auto w-full object-cover"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Persyaratan Pendaftaran */}
      {d.persyaratan && d.persyaratan.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-center text-base font-extrabold text-slate-900">
            Persyaratan Pendaftaran
          </h2>
          <div className="mx-auto max-w-3xl space-y-3">
            {d.persyaratan.map((p) => (
              <div
                key={p.title}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <Copy className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Biaya Pendidikan */}
      {d.biaya && (d.biaya.pendaftaran || d.biaya.syahriyah) && (
        <section className="space-y-5">
          <h2 className="text-center text-base font-extrabold text-slate-900">
            Biaya Pendidikan
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {d.biaya.pendaftaran && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="border-b border-slate-100 pb-5 text-center">
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    BIAYA PENDAFTARAN
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {d.biaya.pendaftaran.nominal}
                  </p>
                  {d.biaya.pendaftaran.note && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {d.biaya.pendaftaran.note}
                    </p>
                  )}
                </div>
                {d.biaya.pendaftaran.items && (
                  <ul className="mt-5 space-y-2 text-xs text-slate-700">
                    {d.biaya.pendaftaran.items.map((it) => (
                      <li key={it} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {d.biaya.syahriyah && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="border-b border-slate-100 pb-5 text-center">
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    BIAYA SYAHRIYAH (BULANAN)
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {d.biaya.syahriyah.nominal}
                  </p>
                  {d.biaya.syahriyah.note && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {d.biaya.syahriyah.note}
                    </p>
                  )}
                </div>
                <ul className="mt-5 space-y-2 text-xs text-slate-700">
                  {d.biaya.syahriyah.items?.map((it) => (
                    <li key={it} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{it}</span>
                    </li>
                  ))}
                  {d.biaya.syahriyah.excludedItems?.map((ex) => (
                    <li
                      key={ex}
                      className="flex items-start gap-2 text-slate-400 line-through"
                    >
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* CTA Banner Biru-Teal */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1d3b96] via-[#175296] to-[#0c6966] p-8 text-center text-white shadow-md sm:p-10">
        <h3 className="text-xl font-extrabold sm:text-2xl">
          {d.cta?.title || `Daftar ${program.name}`}
        </h3>
        <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-blue-100/90 sm:text-sm">
          {d.cta?.description ||
            "Segera daftarkan putra/putri Anda melalui portal PPDB Online atau konsultasi via WhatsApp."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/ppdb"
            className="rounded-xl bg-amber-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
          >
            Daftar Sekarang ke Form PPDB
          </Link>
          {d.cta?.waLink && (
            <a
              href={d.cta.waLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{d.cta.waText || "Konsultasi via WA"}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProgramDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Memuat detail program...
        </div>
      }
    >
      <ProgramDetailContent />
    </Suspense>
  );
}
