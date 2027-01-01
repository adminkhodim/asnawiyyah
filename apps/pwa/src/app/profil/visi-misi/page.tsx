"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Home, Target } from "lucide-react";

export default function VisiMisiPage() {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/pengaturan?select=*`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (!mounted || !Array.isArray(rows)) return;
        for (const r of rows) {
          if (r && typeof r === "object") {
            const val =
              r.visi_misi ||
              r.tujuan_visi_misi ||
              ((r.key === "visi_misi" || r.key === "tujuan_visi_misi") &&
                r.value);
            if (typeof val === "string" && val.trim()) {
              setContent(val.replace(/<[^>]+>/g, " ").trim());
              break;
            }
          }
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

  return (
    <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Link
            href="/profil"
            aria-label="Kembali ke Profil"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="leading-tight">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0f7a46]">
              Profil PPTQ Asnawiyyah
            </p>
            <h1 className="text-base font-bold text-slate-800">
              Visi &amp; Misi
            </h1>
          </div>
        </div>
        <Link
          href="/"
          aria-label="Kembali ke Beranda"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <Home className="h-4 w-4" />
        </Link>
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-100 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-white text-[#0f7a46] shadow-xs">
            <Target className="h-5 w-5" />
          </span>
          <h2 className="text-sm font-extrabold text-slate-800">
            Arah &amp; Tujuan
          </h2>
        </div>

        {loading ? (
          <div className="h-20 animate-pulse rounded-xl bg-slate-200/70" />
        ) : content ? (
          <p className="whitespace-pre-line">{content}</p>
        ) : (
          <p className="text-slate-400">Visi misi belum ditambahkan.</p>
        )}
      </div>
    </div>
  );
}
