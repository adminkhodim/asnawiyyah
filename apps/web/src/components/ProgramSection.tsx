"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface ProgramItem {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  desc: string;
  image?: string;
  points: string[];
}

const DEFAULT_PROGRAMS: ProgramItem[] = [
  {
    id: "sd-islam",
    badge: "Anak-anak",
    badgeColor: "bg-sky-600",
    title: "SD Islam Unggulan Asnawiyyah",
    desc: "Pendidikan Sekolah Dasar Islam Unggulan memadukan kurikulum nasional dan Pendidikan Religi dengan penerapan nilai-nilai Al-Qur'an.",
    points: [
      "Kurikulum Merdeka",
      "Metode membaca Qiroati",
      "Program Tahfidz 30 Juz",
    ],
  },
  {
    id: "tahfidz-anak",
    badge: "Anak-Anak",
    badgeColor: "bg-emerald-600",
    title: "Pesantren Tahfidz Anak",
    desc: "Program khusus hafalan Al-Qur'an untuk anak-anak dengan metode seru dan menyenangkan.",
    points: [
      "Metode Muri-Q & Tajwid Aisyah",
      "Target 30 Juz Mutqin Usia Belia",
      "Pendampingan Pengasuh 24 Jam",
    ],
  },
  {
    id: "dewasa-putra",
    badge: "Dewasa Putra",
    badgeColor: "bg-slate-800",
    title: "Pesantren Dewasa Putra",
    desc: "Program intensif tahfidz dan pendalaman kitab kuning untuk santri dewasa putra.",
    points: [
      "Kombinasi Tahfidz & Dirasah Islamiyah",
      "Sanad Al-Qur'an s/d Rasulullah SAW",
      "Lingkungan Kondusif & Bebas Gadget",
    ],
  },
  {
    id: "dewasa-putri",
    badge: "Dewasa Putri",
    badgeColor: "bg-purple-700",
    title: "Pesantren Dewasa Putri",
    desc: "Program intensif tahfidz Al-Qur'an dan fiqih wanita untuk santri dewasa putri.",
    points: [
      "Sanad keilmuan yang Unggul dan Jelas",
      "Integrasi Pendidikan Al-Qur'an dan Formal",
      "Privasi & Keamanan Terjaga",
    ],
  },
];

export function ProgramSection() {
  const [programs, setPrograms] = useState<ProgramItem[]>(DEFAULT_PROGRAMS);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(`${sbUrl}/rest/v1/programs?status=eq.published&order=sort_order.asc`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted || !Array.isArray(list) || list.length === 0) return;
        setPrograms(
          list.map((item: Record<string, unknown>, idx: number) => {
            let highlights: string[] = [];
            if (Array.isArray(item.highlights_json)) {
              highlights = item.highlights_json as string[];
            } else if (typeof item.highlights_json === "string") {
              try {
                const parsed = JSON.parse(item.highlights_json);
                if (Array.isArray(parsed)) highlights = parsed;
              } catch {
                // ignore parse error
              }
            }
            return {
              id: String(item.id || `prog-${idx}`),
              badge: String(item.badge || "Program"),
              badgeColor: "bg-emerald-700",
              title: String(item.name || item.title || "Program Pesantren"),
              desc: String(item.description || item.summary || ""),
              image: String(item.image || item.image_url || ""),
              points: highlights.slice(0, 3),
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
    <section id="program" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
            JENJANG &amp; PEMBINAAN
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Program Unggulan Pesantren
          </h2>
        </div>
        <Link
          href="/pendidikan/semua-program-pilihan"
          className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
        >
          Lihat Seluruh Kurikulum →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {programs.map((prog) => (
          <Link
            key={prog.id}
            href={`/pendidikan/${prog.id === "sd-islam" ? "sd-islam-unggulan" : prog.id}`}
            className="block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="relative h-44 bg-gradient-to-br from-emerald-900 to-emerald-700">
              {prog.image && (
                <img
                  src={prog.image}
                  alt={prog.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
              <span
                className={`absolute top-3 left-3 inline-block rounded-full px-3 py-1 text-[10px] font-bold text-white shadow-sm ${prog.badgeColor}`}
              >
                {prog.badge}
              </span>
            </div>
            <div className="space-y-3 p-5">
              <h3 className="text-base font-bold text-slate-900">
                {prog.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                {prog.desc}
              </p>
              {prog.points.length > 0 && (
                <ul className="space-y-1.5 pt-2 text-xs text-slate-600">
                  {prog.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="font-bold text-emerald-600">✓</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
