"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, MapPin, ChevronRight } from "lucide-react";

interface PrayerTimes {
  Subuh: string;
  Zuhur: string;
  Asar: string;
  Magrib: string;
  Isya: string;
}

const DEFAULT_PRAYER_TIMES: PrayerTimes = {
  Subuh: "04:10",
  Zuhur: "11:43",
  Asar: "15:08",
  Magrib: "17:58",
  Isya: "19:13",
};

const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"] as const;
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

function getJavaneseDay(date: Date): string {
  // Reference: 1 Jan 1970 (UTC) was Thursday Wage (index 3)
  const utcDays = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
  const pasaranIdx = (((utcDays + 3) % 5) + 5) % 5;
  return `${HARI[date.getDay()]} ${PASARAN[pasaranIdx]}`;
}

function getHijriDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}

function getGregorianDate(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getNextPrayer(now: Date, times: PrayerTimes) {
  const entries = Object.entries(times) as [keyof PrayerTimes, string][];
  for (const [name, timeStr] of entries) {
    const [h, m] = timeStr.split(":").map(Number);
    const target = new Date(now);
    target.setHours(h, m, 0, 0);
    if (target.getTime() > now.getTime()) {
      return { name, timeStr, diffMs: target.getTime() - now.getTime() };
    }
  }
  const [h, m] = times.Subuh.split(":").map(Number);
  const target = new Date(now);
  target.setDate(target.getDate() + 1);
  target.setHours(h, m, 0, 0);
  return {
    name: "Subuh" as keyof PrayerTimes,
    timeStr: times.Subuh,
    diffMs: target.getTime() - now.getTime(),
  };
}

function formatCountdown(diffMs: number): string {
  const totalSec = Math.max(0, Math.floor(diffMs / 1000));
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export function PrayerCard() {
  const [times, setTimes] = useState<PrayerTimes>(DEFAULT_PRAYER_TIMES);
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

    // Kab. Demak coordinates, method 20 (Kemenag RI)
    fetch(
      `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=-6.8944&longitude=110.6383&method=20`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const t = json?.data?.timings;
        if (!mounted || !t) return;
        const clean = (v: string) => String(v || "").split(" ")[0];
        setTimes({
          Subuh: clean(t.Fajr) || DEFAULT_PRAYER_TIMES.Subuh,
          Zuhur: clean(t.Dhuhr) || DEFAULT_PRAYER_TIMES.Zuhur,
          Asar: clean(t.Asr) || DEFAULT_PRAYER_TIMES.Asar,
          Magrib: clean(t.Maghrib) || DEFAULT_PRAYER_TIMES.Magrib,
          Isya: clean(t.Isha) || DEFAULT_PRAYER_TIMES.Isya,
        });
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const next = now ? getNextPrayer(now, times) : null;

  return (
    <Link
      href="/ibadah"
      aria-label="Buka Portal Ibadah Jadwal Sholat"
      className="block rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800 p-4 text-white shadow-sm transition active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-100">
            <MapPin className="h-3.5 w-3.5" />
            <span>Kab. Demak, Jawa Tengah</span>
          </div>
          {now && (
            <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-200">
              {getJavaneseDay(now)}
            </span>
          )}
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <Clock className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-emerald-100">
            Waktu Sholat Berikutnya
          </p>
          <p className="text-xl font-extrabold tracking-tight">
            {next ? `${next.name} ${next.timeStr} WIB` : "Memuat jadwal..."}
          </p>
        </div>
        {next && (
          <div className="rounded-xl bg-black/20 px-2.5 py-1.5 text-right font-mono text-sm font-bold tracking-wider text-amber-200">
            {formatCountdown(next.diffMs)}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] text-emerald-50">
        <span>
          {now ? `${getGregorianDate(now)} • ${getHijriDate(now)}` : "—"}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0" />
      </div>
    </Link>
  );
}
