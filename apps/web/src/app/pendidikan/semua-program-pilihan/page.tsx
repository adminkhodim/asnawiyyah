"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface ProgramItem {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  desc: string;
  image?: string;
}

const BADGE_COLORS: Record<string, string> = {
  "sd-islam": "bg-sky-500",
  "tahfidz-anak": "bg-amber-500",
  "dewasa-putra": "bg-emerald-600",
  "dewasa-putri": "bg-purple-600",
};

export default function ProgramListPage() {
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/programs?status=eq.published&order=sort_order.asc`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        if (!Array.isArray(list)) return;
        setPrograms(
          list.map((item: Record<string, unknown>, idx: number) => {
            const id = String(item.id || `prog-${idx}`);
            return {
              id,
              badge: String(item.badge || "Program").toUpperCase(),
              badgeColor: BADGE_COLORS[id] || "bg-emerald-600",
              title: String(item.name || item.title || "Program Pesantren"),
              desc: String(item.description || item.summary || ""),
              image: String(item.image || item.image_url || ""),
            };
          })
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
            PROGRAM PILIHAN
          </p>
          <h1 className="text-xl font-extrabold text-slate-900">
            Pilihan jenjang &amp; program pendidikan Al-Qur&apos;an
          </h1>
        </div>
      </div>

      {/* Grid 3 Kolom Image-Overlay Cards */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat program...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {programs.map((prog) => (
            <Link
              key={prog.id}
              href={`/pendidikan/${prog.id === "sd-islam" ? "sd-islam-unggulan" : prog.id}`}
              className="group relative h-64 overflow-hidden rounded-3xl bg-emerald-950 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              {prog.image && (
                <img
                  src={prog.image}
                  alt={prog.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 space-y-1.5 p-5 text-white">
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-block rounded-full px-3 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase ${prog.badgeColor}`}
                  >
                    {prog.badge}
                  </span>
                  <span className="text-[11px] font-bold text-amber-400 group-hover:underline">
                    selengkapnya ›
                  </span>
                </div>
                <h2 className="text-lg font-extrabold leading-snug">
                  {prog.title}
                </h2>
                <p className="line-clamp-1 text-xs text-slate-200/90">
                  {prog.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
