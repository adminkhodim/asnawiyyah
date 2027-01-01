"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface JadwalItem {
  id: string;
  waktu: string;
  kegiatan: string;
  deskripsi?: string;
  tipe?: string;
  badge?: string;
}

const TABS = [
  { key: "harian", label: "Harian", heading: "RUTINITAS SANTRI HARIAN" },
  { key: "mingguan", label: "Mingguan", heading: "AGENDA MINGGUAN SANTRI" },
  { key: "bulanan", label: "Bulanan", heading: "AGENDA BULANAN SANTRI" },
  { key: "tahunan", label: "Tahunan", heading: "AGENDA TAHUNAN PESANTREN" },
] as const;

export default function JadwalSantriPage() {
  const [items, setItems] = useState<JadwalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("harian");

  useEffect(() => {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(`${sbUrl}/rest/v1/jadwal_kegiatan?status=eq.Aktif&order=urutan.asc`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setItems(data);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter(
    (it) => (it.tipe || "harian").toLowerCase() === activeTab
  );
  const currentTab = TABS.find((t) => t.key === activeTab) || TABS[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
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
            INFORMASI SANTRI
          </p>
          <h1 className="text-xl font-extrabold text-slate-900">
            Jadwal Kegiatan Pesantren
          </h1>
        </div>
      </div>

      {/* Tabs Filter */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-2xl bg-slate-100 p-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-xl px-5 py-2 text-xs font-bold transition ${
                activeTab === tab.key
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-emerald-600" />
          <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
            {currentTab.heading}
          </h2>
        </div>
        {activeTab === "harian" && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            24 Jam
          </span>
        )}
      </div>

      {/* Timeline List */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat jadwal kegiatan...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Belum ada jadwal untuk kategori {currentTab.label}.
        </div>
      ) : (
        <div className="relative space-y-4 pl-6 before:absolute before:top-4 before:bottom-4 before:left-[7px] before:w-0.5 before:bg-slate-200">
          {filtered.map((item) => {
            const isHafalan =
              (item.badge || "").toLowerCase().includes("hafalan") ||
              item.kegiatan.toLowerCase().includes("hafalan");
            return (
              <div key={item.id} className="relative">
                {/* Timeline Dot */}
                <span
                  className={`absolute top-6 -left-6 h-3.5 w-3.5 rounded-full border-2 border-white shadow-2xs ${
                    isHafalan ? "bg-amber-500" : "bg-emerald-600"
                  }`}
                />

                {/* Card */}
                <div
                  className={`rounded-2xl border p-5 shadow-2xs ${
                    isHafalan
                      ? "border-amber-200 bg-amber-50/70"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                        isHafalan
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {item.waktu}
                    </span>
                    {item.badge && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isHafalan
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-sm font-extrabold text-slate-900">
                    {item.kegiatan}
                  </h3>
                  {item.deskripsi && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
