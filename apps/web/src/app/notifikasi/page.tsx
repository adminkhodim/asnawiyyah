"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Calendar } from "lucide-react";

interface NotifikasiItem {
  id: string;
  judul: string;
  pesan: string;
  kategori: string;
  tanggal: string;
}

const FILTERS = ["Semua", "Pengumuman", "Kegiatan"] as const;

export default function NotifikasiPage() {
  const [items, setItems] = useState<NotifikasiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("Semua");

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/notifikasi?order=created_at.desc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (!Array.isArray(rows)) return;
        setItems(
          rows.map((r: Record<string, unknown>, idx: number) => ({
            id: String(r.id || idx),
            judul: String(r.judul || r.title || "Pengumuman Pesantren"),
            pesan: String(r.pesan || r.isi || r.deskripsi || ""),
            kategori: String(r.kategori || "Pengumuman"),
            tanggal: String(r.tanggal || r.created_at || "").slice(0, 10),
          }))
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    filter === "Semua"
      ? items
      : items.filter((it) =>
          it.kategori.toLowerCase().includes(filter.toLowerCase())
        );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
              PUSAT INFORMASI
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              Notifikasi &amp; Pengumuman
            </h1>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <Bell className="h-3.5 w-3.5" />
          <span>{items.length} Info</span>
        </span>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              filter === f
                ? "bg-emerald-700 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat notifikasi...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Belum ada notifikasi atau pengumuman terbaru.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 uppercase">
                  {item.kategori}
                </span>
                {item.tanggal && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar className="h-3 w-3" />
                    {item.tanggal}
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-sm font-extrabold text-slate-900">
                {item.judul}
              </h2>
              {item.pesan && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.pesan}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
