"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";

interface ProgramCardData {
  id: string;
  judul: string;
  badge: string;
  badgeClass: string;
  deskripsi: string;
  gambar: string;
  href: string;
}

const DEFAULT_PROGRAMS: ProgramCardData[] = [
  {
    id: "sd-islam",
    judul: "SD Islam Unggulan Asnawiyyah",
    badge: "Anak-anak",
    badgeClass: "bg-blue-500 text-white",
    deskripsi:
      "Pendidikan Sekolah Dasar Islam Unggulan memadukan kurikulum nasional dan Pendidikan Religi dengan penerapan nilai-nilai Al-Qur'an.",
    gambar: "",
    href: "/program/sd-islam-unggulan",
  },
  {
    id: "tahfidz-anak",
    judul: "Pesantren Tahfidz Anak",
    badge: "Anak-Anak",
    badgeClass: "bg-amber-500 text-emerald-950",
    deskripsi:
      "Program khusus hafalan Al-Qur'an untuk anak-anak dengan metode seru dan menyenangkan.",
    gambar: "",
    href: "/program/tahfidz-anak",
  },
  {
    id: "dewasa-putra",
    judul: "Pesantren Dewasa Putra",
    badge: "Dewasa Putra",
    badgeClass: "bg-[#0f7a46] text-white",
    deskripsi:
      "Program intensif tahfidz dan pendalaman kitab kuning untuk santri dewasa putra.",
    gambar: "",
    href: "/program/dewasa-putra",
  },
  {
    id: "dewasa-putri",
    judul: "Pesantren Dewasa Putri",
    badge: "Dewasa Putri",
    badgeClass: "bg-purple-600 text-white",
    deskripsi:
      "Program intensif tahfidz Al-Qur'an dan fiqih wanita untuk santri dewasa putri.",
    gambar: "",
    href: "/program/dewasa-putri",
  },
];

function getBadgeStyle(label: string, idx: number): string {
  const lower = label.toLowerCase();
  if (lower.includes("putri")) return "bg-purple-600 text-white";
  if (lower.includes("putra")) return "bg-[#0f7a46] text-white";
  if (lower.includes("tahfidz") || idx === 1) return "bg-amber-500 text-emerald-950";
  if (lower.includes("anak") || lower.includes("sd") || idx === 0) return "bg-blue-500 text-white";
  return "bg-[#0f7a46] text-white";
}

function getProgramHref(slug: string, judul: string): string {
  const lower = `${slug} ${judul}`.toLowerCase();
  if (lower.includes("sd islam") || lower.includes("sd-islam") || lower.includes("sdiu")) {
    return "/program/sd-islam-unggulan";
  }
  if (lower.includes("tahfidz anak") || lower.includes("tahfidz-anak")) {
    return "/program/tahfidz-anak";
  }
  if (lower.includes("putri")) {
    return "/program/dewasa-putri";
  }
  if (lower.includes("putra")) {
    return "/program/dewasa-putra";
  }
  return "/program";
}

export default function ProgramPage() {
  const [programs, setPrograms] = useState<ProgramCardData[]>(DEFAULT_PROGRAMS);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(`${sbUrl}/rest/v1/programs?status=eq.published&order=sort_order.asc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted || !Array.isArray(list) || list.length === 0) return;
        setPrograms(
          list.map((r: Record<string, unknown>, idx: number) => {
            const judul = String(r.name || r.title || r.nama || r.judul || "Program Pesantren");
            const badge = String(r.badge || r.kategori || r.jenjang || "Program").trim();
            const slug = String(r.slug || r.id || "");
            const deskripsi = String(r.description || r.summary || r.deskripsi || r.ringkasan || "")
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim();
            const gambar = String(r.image || r.image_url || r.gambar_url || r.gambar || r.cover_url || "").trim();
            return {
              id: String(r.id || slug || `prog-${idx}`),
              judul,
              badge,
              badgeClass: getBadgeStyle(`${badge} ${judul}`, idx),
              deskripsi,
              gambar,
              href: getProgramHref(slug, judul),
            };
          })
        );
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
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
            Program Pilihan
          </p>
          <h1 className="text-[15px] font-bold leading-snug text-slate-800">
            Pilihan jenjang &amp; program pendidikan Al-Qur&apos;an
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {programs.map((item) => {
          const hasImg = Boolean(item.gambar && !brokenImages[item.id]);
          const isExternal = item.href.startsWith("http");
          const cardBody = (
            <div className="group relative flex aspect-[21/9] w-full flex-col justify-end overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-3.5 shadow-sm transition hover:shadow-md">
              {hasImg && (
                <img
                  src={item.gambar}
                  alt={item.judul}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                  }
                  className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              <div className="relative z-10 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase shadow ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                    <span>selengkapnya</span>
                    <ChevronRight className="h-2.5 w-2.5" />
                  </span>
                </div>
                <h2 className="text-base font-bold leading-snug text-white">
                  {item.judul}
                </h2>
                {item.deskripsi && (
                  <p className="line-clamp-1 text-[10px] leading-normal text-emerald-100">
                    {item.deskripsi}
                  </p>
                )}
              </div>
            </div>
          );

          return isExternal ? (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="block"
            >
              {cardBody}
            </a>
          ) : (
            <Link key={item.id} href={item.href} className="block">
              {cardBody}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
