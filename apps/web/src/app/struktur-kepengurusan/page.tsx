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
  { nama: "KH. M. Muchozin", jabatan: "PENDIRI", foto: "" },
  { nama: "Nyai Hj. Siti Hajar Harni", jabatan: "PENDIRI", foto: "" },
  {
    nama: "KH. Ibrahim Cholilullah",
    jabatan: "PENGASUH",
    foto: "/assets/img/abi-cholil.jpg",
  },
  { nama: "Umi Anisatul Qori'ah", jabatan: "PENGASUH", foto: "" },
  { nama: "Uma Lailatul Mubarokah", jabatan: "PENGASUH", foto: "" },
  { nama: "Ayah Moh. Rivan Aminudin", jabatan: "PENGASUH", foto: "" },
  { nama: "Nadia Sindiani", jabatan: "KETUA", foto: "" },
  { nama: "Siti Shofia Salma", jabatan: "WAKIL KETUA I", foto: "" },
];

export default function PengurusPage() {
  const [list, setList] = useState<PengurusItem[]>(DEFAULT_PENGURUS);

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) return;

    fetch(`${sbUrl}/rest/v1/pengaturan?select=*`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (!Array.isArray(rows)) return;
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
            parsed.map((p: Record<string, string>) => ({
              nama: p.nama || p.name || "",
              jabatan: (p.jabatan || p.role || "PENGURUS").toUpperCase(),
              foto: p.foto || p.photo || p.gambar || p.image || "",
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/profil"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
              PROFIL PPTQ ASNAWIYYAH
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              Struktur Kepengurusan
            </h1>
          </div>
        </div>
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <Home className="h-4 w-4" />
        </Link>
      </div>

      {/* 4-column Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((item) => (
          <div
            key={`${item.nama}-${item.jabatan}`}
            className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-emerald-600 bg-emerald-50">
              {item.foto ? (
                <img
                  src={item.foto}
                  alt={item.nama}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-extrabold text-emerald-800">
                  {item.nama
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")}
                </div>
              )}
            </div>
            <span className="mt-4 inline-block rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
              {item.jabatan}
            </span>
            <h2 className="mt-2 text-sm font-bold text-slate-900">
              {item.nama}
            </h2>
          </div>
        ))}
      </div>
    </div>
  );
}
