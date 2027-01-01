"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell } from "lucide-react";

interface JadwalItem {
  id: string;
  waktu: string;
  kegiatan: string;
  deskripsi: string;
  tipe: string;
  badge: string;
}

const TABS = [
  { key: "harian", label: "Harian", heading: "RUTINITAS SANTRI HARIAN" },
  { key: "mingguan", label: "Mingguan", heading: "AGENDA MINGGUAN PESANTREN" },
  { key: "bulanan", label: "Bulanan", heading: "AGENDA BULANAN SANTRI" },
  { key: "tahunan", label: "Tahunan", heading: "CALENDAR EVENT TAHUNAN PESANTREN" },
] as const;

const BULANAN_BADGE_COLORS = [
  "bg-emerald-100 text-[#0f7a46]",
  "bg-amber-100 text-amber-800",
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
] as const;

function getCategoryPillColor(badge: string): string {
  const lower = badge.toLowerCase();
  if (lower.includes("sunnah") || lower.includes("ramadhan")) return "bg-emerald-100 text-emerald-800";
  if (lower.includes("rutin") || lower.includes("muharram")) return "bg-amber-100 text-amber-800";
  if (lower.includes("ekstra") || lower.includes("syawal")) return "bg-blue-100 text-blue-800";
  if (lower.includes("sambang") || lower.includes("rajab")) return "bg-purple-100 text-purple-800";
  return "bg-[#e6f6ee] text-[#0f7a46]";
}

export default function JadwalKegiatanPage() {
  const [items, setItems] = useState<JadwalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("harian");

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/jadwal_kegiatan?status=eq.Aktif&order=urutan.asc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => ({
              id: String(r.id || `jad-${idx}`),
              waktu: String(r.waktu || r.jam || "").trim(),
              kegiatan: String(r.kegiatan || r.judul || r.nama_kegiatan || "Kegiatan"),
              deskripsi: String(r.deskripsi || r.keterangan || "").trim(),
              tipe: String(r.tipe || "harian").toLowerCase().trim(),
              badge: String(r.badge || r.kategori || "").trim(),
            }))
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

  const currentTab = TABS.find((t) => t.key === activeTab) || TABS[0];
  const filtered = items.filter((it) => it.tipe === activeTab);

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
            Informasi Santri
          </p>
          <h1 className="text-base font-bold text-slate-800">
            Jadwal Kegiatan Pesantren
          </h1>
        </div>
      </div>

      <div className="flex gap-1 rounded-2xl bg-slate-100 p-1">
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 rounded-xl py-2 text-[11px] font-bold transition ${
                active
                  ? "bg-white text-[#0f5c35] shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1">
        <h2 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>{currentTab.heading}</span>
        </h2>
        {activeTab === "harian" && (
          <span className="rounded-full bg-[#e6f6ee] px-2.5 py-0.5 text-[10px] font-bold text-[#0f7a46]">
            24 Jam
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">
          Belum ada agenda untuk kategori ini.
        </p>
      ) : activeTab === "harian" ? (
        <div className="ml-2 space-y-2.5 border-l-2 border-emerald-100 pl-4">
          {filtered.map((item) => {
            const isHighlight =
              item.badge.toLowerCase().includes("hafalan") ||
              item.badge.toLowerCase().includes("kajian") ||
              item.kegiatan.toLowerCase().includes("halaqah") ||
              item.kegiatan.toLowerCase().includes("kajian kitab");
            return (
              <div key={item.id} className="relative">
                <span
                  className={`absolute -left-[23px] top-4 h-3 w-3 rounded-full border-2 border-white ${
                    isHighlight ? "bg-amber-500" : "bg-[#0f7a46]"
                  }`}
                />
                <div
                  className={`space-y-1.5 rounded-2xl border p-3 ${
                    isHighlight
                      ? "border-amber-100 bg-amber-50/50"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isHighlight
                          ? "bg-amber-100 text-amber-800"
                          : "bg-[#e6f6ee] text-[#0f7a46]"
                      }`}
                    >
                      {item.waktu}
                    </span>
                    {item.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          isHighlight
                            ? "bg-amber-200/80 text-amber-900"
                            : "bg-slate-200/80 text-slate-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <h3
                    className={`text-xs font-extrabold ${
                      isHighlight ? "text-amber-900" : "text-slate-800"
                    }`}
                  >
                    {item.kegiatan}
                  </h3>
                  {item.deskripsi && (
                    <p className="text-[11px] leading-relaxed text-slate-500">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === "bulanan" ? (
        <div className="space-y-3">
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-start gap-3.5 rounded-2xl border border-slate-100 bg-slate-50 p-4"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold ${
                  BULANAN_BADGE_COLORS[idx % BULANAN_BADGE_COLORS.length]
                }`}
              >
                P-{idx + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
                    {item.waktu || `PEKAN KE-${idx + 1}`}
                  </span>
                  <Link
                    href="/kalender"
                    aria-label="Lihat di Kalender"
                    className="text-slate-400 hover:text-[#0f7a46]"
                  >
                    <Bell className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <h3 className="text-xs font-extrabold text-slate-800">
                  {item.kegiatan}
                </h3>
                {item.deskripsi && (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    {item.deskripsi}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                {activeTab === "mingguan" ? (
                  <span className="text-xs font-bold text-[#0f5c35]">
                    {item.waktu}
                  </span>
                ) : (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${getCategoryPillColor(
                      item.waktu || item.badge
                    )}`}
                  >
                    {item.waktu}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  {activeTab === "mingguan" && item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${getCategoryPillColor(
                        item.badge
                      )}`}
                    >
                      {item.badge}
                    </span>
                  )}
                  <Link
                    href="/kalender"
                    aria-label="Tambahkan Pengingat ke Kalender"
                    className="text-slate-400 hover:text-[#0f7a46]"
                  >
                    <Bell className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <h3 className="text-xs font-extrabold text-slate-800">
                {item.kegiatan}
              </h3>
              {item.deskripsi && (
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {item.deskripsi}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
