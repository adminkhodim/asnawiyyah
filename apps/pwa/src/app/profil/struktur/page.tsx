"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

interface PengurusItem {
  nama: string;
  jabatan: string;
  foto?: string;
}

const DEFAULT_PENGURUS: PengurusItem[] = [
  { nama: "KH. M. Muchozin", jabatan: "Pendiri" },
  { nama: "Nyai Hj. Siti Hajar Harni", jabatan: "Pendiri" },
  { nama: "KH. Ibrahim Cholilullah", jabatan: "Pengasuh" },
  { nama: "Umi Anisatul Qori'ah", jabatan: "Pengasuh" },
  { nama: "Uma Lailatul Mubarokah", jabatan: "Pengasuh" },
  { nama: "Ayah Moh. Rivan Aminudin", jabatan: "Pengasuh" },
  { nama: "Nadia Sindiani", jabatan: "Ketua" },
  { nama: "Siti Shofia Salma", jabatan: "Wakil Ketua I" },
  { nama: "Seli Fran Siska", jabatan: "Wakil Ketua II" },
  { nama: "Siti Laila Fazidah", jabatan: "Wakil Ketua III" },
  { nama: "Saniatul Lathoif Muhayinah", jabatan: "Sekretaris I" },
  { nama: "Nurul Khoidah", jabatan: "Sekretaris II" },
  { nama: "Zuyyina Indana Zulfa", jabatan: "Bendahara I" },
  { nama: "Siti Alfiyatur Rohmaniah", jabatan: "Bendahara II" },
  { nama: "Isbahatul Faqihah", jabatan: "Bendahara III" },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function StrukturPage() {
  const [list, setList] = useState<PengurusItem[]>(DEFAULT_PENGURUS);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(`${sbUrl}/rest/v1/pengaturan?select=*`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (!mounted || !Array.isArray(rows)) return;
        let rawStruct: unknown = null;
        for (const r of rows) {
          if (r && typeof r === "object") {
            if (r.struktur_kepengurusan) {
              rawStruct = r.struktur_kepengurusan;
              break;
            }
            if (
              (r.key === "struktur_kepengurusan" ||
                r.id === "struktur_kepengurusan") &&
              r.value
            ) {
              rawStruct = r.value;
              break;
            }
          }
        }
        if (!rawStruct) return;
        const parsed =
          typeof rawStruct === "string" ? JSON.parse(rawStruct) : rawStruct;
        if (Array.isArray(parsed) && parsed.length > 0) {
          setList(
            parsed.map((p: Record<string, unknown>) => ({
              nama: String(p.nama || p.name || "Pengurus"),
              jabatan: String(p.jabatan || p.role || "Pengurus"),
              foto: String(p.foto || p.foto_url || p.gambar || p.image || "").trim(),
            }))
          );
        }
      })
      .catch(() => {});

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
              Struktur Kepengurusan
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

      <div className="grid grid-cols-2 gap-3">
        {list.map((item, idx) => {
          const key = `${item.nama}-${idx}`;
          const hasImg = Boolean(item.foto && !broken[key]);
          return (
            <div
              key={key}
              className="flex flex-col items-center space-y-2.5 rounded-3xl border border-slate-100 bg-slate-50 p-4 text-center transition hover:shadow-md"
            >
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#0f7a46] bg-white shadow-sm">
                {hasImg ? (
                  <img
                    src={item.foto}
                    alt={item.nama}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBroken((prev) => ({ ...prev, [key]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-extrabold text-[#0f7a46]">
                    {getInitials(item.nama)}
                  </span>
                )}
              </div>
              <span className="rounded-full bg-[#e6f6ee] px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-[#0f5c35]">
                {item.jabatan}
              </span>
              <h2 className="text-xs font-bold leading-snug text-slate-800">
                {item.nama}
              </h2>
            </div>
          );
        })}
      </div>
    </div>
  );
}
