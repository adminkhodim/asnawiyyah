"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  BookMarked,
  Clock,
  MapPin,
  Sparkles,
  ScrollText,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

interface ScheduleRow {
  label: string;
  time: string;
  isMain: boolean;
}

const DEFAULT_SCHEDULE: ScheduleRow[] = [
  { label: "Imsak", time: "04:00", isMain: false },
  { label: "Subuh", time: "04:10", isMain: true },
  { label: "Terbit", time: "05:27", isMain: false },
  { label: "Zuhur", time: "11:43", isMain: true },
  { label: "Asar", time: "15:08", isMain: true },
  { label: "Magrib", time: "17:58", isMain: true },
  { label: "Isya", time: "19:13", isMain: true },
];

const BACAAN_MODULES = [
  {
    slug: "maulid-dibai",
    title: "Maulid Diba'i",
    arabic: "المولد الديبعي",
    desc: "Bacaan Maulid lengkap karya Imam Abdurrahman ad-Diba'i",
    icon: Sparkles,
  },
  {
    slug: "qasidah-burdah",
    title: "Qasidah Burdah",
    arabic: "قصيدة البردة",
    desc: "10 Fasal lengkap Arab, transliterasi, dan terjemahan",
    icon: ScrollText,
  },
  {
    slug: "manaqib",
    title: "Manaqib",
    arabic: "مناقب الشيخ عبد القادر",
    desc: "Kitab Al-Lujain ad-Dani (9 Bab / Fashl)",
    icon: BookMarked,
  },
  {
    slug: "tahlil-yasin",
    title: "Tahlil & Yasin",
    arabic: "يس والتهليل",
    desc: "Hadhrah Fatihah khusus masyayikh, Yasin & Tahlil",
    icon: BookOpen,
  },
] as const;

function getNextMainPrayer(now: Date, rows: ScheduleRow[]) {
  const mainRows = rows.filter((r) => r.isMain);
  for (const row of mainRows) {
    const [h, m] = row.time.split(":").map(Number);
    const target = new Date(now);
    target.setHours(h, m, 0, 0);
    if (target.getTime() > now.getTime()) {
      return { label: row.label, time: row.time, diffMs: target.getTime() - now.getTime() };
    }
  }
  const subuh = mainRows[0];
  const [h, m] = subuh.time.split(":").map(Number);
  const target = new Date(now);
  target.setDate(target.getDate() + 1);
  target.setHours(h, m, 0, 0);
  return { label: subuh.label, time: subuh.time, diffMs: target.getTime() - now.getTime() };
}

function formatCountdown(diffMs: number): string {
  const totalSec = Math.max(0, Math.floor(diffMs / 1000));
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export default function IbadahPage() {
  const [rows, setRows] = useState<ScheduleRow[]>(DEFAULT_SCHEDULE);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    let mounted = true;
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, "0");
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const yyyy = today.getFullYear();

    fetch(
      `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=-6.8944&longitude=110.6383&method=20`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const t = json?.data?.timings;
        if (!mounted || !t) return;
        const clean = (v: string, fallback: string) =>
          String(v || "").split(" ")[0] || fallback;
        setRows([
          { label: "Imsak", time: clean(t.Imsak, "04:00"), isMain: false },
          { label: "Subuh", time: clean(t.Fajr, "04:10"), isMain: true },
          { label: "Terbit", time: clean(t.Sunrise, "05:27"), isMain: false },
          { label: "Zuhur", time: clean(t.Dhuhr, "11:43"), isMain: true },
          { label: "Asar", time: clean(t.Asr, "15:08"), isMain: true },
          { label: "Magrib", time: clean(t.Maghrib, "17:58"), isMain: true },
          { label: "Isya", time: clean(t.Isha, "19:13"), isMain: true },
        ]);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const next = now ? getNextMainPrayer(now, rows) : null;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800 p-4 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-100">
                <MapPin className="h-3.5 w-3.5" />
                <span>Kab. Demak · Metode Kemenag RI</span>
              </p>
              <h1 className="mt-1 text-lg font-extrabold tracking-tight">
                {next ? `${next.label} ${next.time} WIB` : "Jadwal Sholat Hari Ini"}
              </h1>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          {next && (
            <div className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-black/20 px-3 py-1 font-mono text-xs font-bold text-amber-200">
              <span>Menuju {next.label}</span>
              <span>{formatCountdown(next.diffMs)}</span>
            </div>
          )}
        </div>

        <div className="divide-y divide-slate-100 px-4 py-1">
          {rows.map((row) => {
            const isNext = next?.label === row.label;
            return (
              <div
                key={row.label}
                className={`flex items-center justify-between py-2.5 text-xs ${
                  isNext ? "font-extrabold text-emerald-700" : "text-slate-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isNext
                        ? "bg-emerald-600"
                        : row.isMain
                          ? "bg-emerald-200"
                          : "bg-slate-200"
                    }`}
                  />
                  <span>{row.label}</span>
                  {isNext && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                      Berikutnya
                    </span>
                  )}
                </span>
                <span className="font-mono font-bold">{row.time} WIB</span>
              </div>
            );
          })}
        </div>
      </div>

      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-slate-900">
          Modul Bacaan &amp; Amaliyah
        </h2>

        <a
          href="https://quran.nu.or.id"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-950 shadow-xs transition hover:bg-emerald-50"
        >
          <div>
            <p className="font-[family-name:var(--font-arabic)] text-base font-bold text-emerald-800">
              القرآن الكريم
            </p>
            <p className="text-xs font-extrabold">Al-Qur&apos;an Online</p>
            <p className="text-[11px] text-emerald-700/80">
              Buka mushaf digital standar Kemenag / NU Online
            </p>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 text-emerald-700" />
        </a>

        <div className="space-y-2">
          {BACAAN_MODULES.map(({ slug, title, arabic, desc, icon: Icon }) => (
            <Link
              key={slug}
              href={`/ibadah/${slug}`}
              className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition hover:border-emerald-200"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-slate-900">{title}</p>
                <p className="font-[family-name:var(--font-arabic)] text-xs text-emerald-700">
                  {arabic}
                </p>
                <p className="line-clamp-1 text-[11px] text-slate-500">{desc}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
