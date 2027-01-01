"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BellOff, CheckCheck } from "lucide-react";

interface NotifItem {
  id: string;
  judul: string;
  pesan: string;
  kategori: string;
  tanggal: string;
}

const READ_STORAGE_KEY = "asnawiyyah_notif_read_ids";
const FILTERS = ["Semua", "Belum Dibaca", "Pengumuman", "Kegiatan"] as const;

export default function NotifikasiPage() {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("Semua");
  const [readIds, setReadIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(READ_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setReadIds(parsed);
      }
    } catch {
      // Ignore
    }

    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/notifikasi?order=created_at.desc&limit=30`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => {
              const rawDate = String(r.created_at || r.tanggal || "");
              const d = rawDate ? new Date(rawDate) : null;
              const tanggal =
                d && !Number.isNaN(d.getTime())
                  ? d.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "";
              return {
                id: String(r.id || `notif-${idx}`),
                judul: String(r.judul || r.title || "Pengumuman"),
                pesan: String(r.pesan || r.isi || r.message || "").trim(),
                kategori: String(r.kategori || "Pengumuman").trim(),
                tanggal,
              };
            })
          );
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

  function markAllRead() {
    const allIds = items.map((i) => i.id);
    setReadIds(allIds);
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(allIds));
    } catch {
      // Ignore
    }
  }

  function markOneRead(id: string) {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === "Belum Dibaca") return !readIds.includes(item.id);
      if (filter === "Pengumuman" || filter === "Kegiatan") {
        return item.kategori.toLowerCase().includes(filter.toLowerCase());
      }
      return true;
    });
  }, [items, filter, readIds]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white px-3.5 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Kembali ke Beranda"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="leading-tight">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
              Pusat Informasi
            </p>
            <h1 className="text-sm font-extrabold text-slate-900">
              Notifikasi &amp; Warta
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          aria-label="Tandai semua sudah dibaca"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#0f7a46] hover:bg-emerald-50"
        >
          <CheckCheck className="h-4 w-4" />
        </button>
      </div>

      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                active
                  ? "bg-[#0f5c35] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-12 text-center shadow-xs">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <BellOff className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-sm font-extrabold text-slate-800">
            Tidak Ada Notifikasi
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Semua pengumuman dan warta terbaru telah Anda baca.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isRead = readIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => markOneRead(item.id)}
                className={`w-full space-y-1 rounded-2xl border p-3.5 text-left shadow-xs transition ${
                  isRead
                    ? "border-slate-100 bg-white"
                    : "border-emerald-200 bg-emerald-50/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="rounded-full bg-[#e6f6ee] px-2 py-0.5 font-extrabold text-[#0f7a46]">
                    {item.kategori}
                  </span>
                  {item.tanggal && (
                    <span className="text-slate-400">{item.tanggal}</span>
                  )}
                </div>
                <h3 className="text-xs font-extrabold text-slate-900">
                  {item.judul}
                </h3>
                {item.pesan && (
                  <p className="text-[11px] leading-relaxed text-slate-600">
                    {item.pesan}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
