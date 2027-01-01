"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Moon } from "lucide-react";

interface PrayerTimes {
  Subuh: string;
  Zuhur: string;
  Asar: string;
  Magrib: string;
  Isya: string;
}

const DEFAULT_PRAYER_TIMES: PrayerTimes = {
  Subuh: "04:02",
  Zuhur: "11:43",
  Asar: "15:10",
  Magrib: "17:58",
  Isya: "19:15",
};

const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"] as const;
const HARI = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

function getJavaneseDay(date: Date): string {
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
      className="flex items-stretch justify-between gap-2 rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] px-3.5 py-3 text-white shadow-sm transition active:scale-[0.99]"
    >
      <div className="flex min-w-0 flex-col justify-between gap-1.5">
        <div className="flex items-center gap-1 text-[11px] font-bold">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#facc15]" />
          <span className="truncate">Kab. Demak, Jawa Tengah</span>
        </div>
        {now && (
          <span className="inline-block w-fit rounded-md bg-black/25 px-2 py-0.5 text-[10px] font-bold text-white/95">
            {getJavaneseDay(now)}
          </span>
        )}
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-100">
          <Calendar className="h-3 w-3 shrink-0" />
          <span>{now ? getGregorianDate(now) : "—"}</span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end justify-between gap-1.5 text-right">
        <div className="text-[11px] font-bold">
          <span className="text-emerald-100">{next ? next.name : "Zuhur"} </span>
          <span className="text-[#facc15]">
            {next ? `${next.timeStr} WIB` : "11:43 WIB"}
          </span>
        </div>
        <div className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-[11px] font-extrabold tracking-wider text-white">
          {next ? formatCountdown(next.diffMs) : "00:00:00"}
        </div>
        <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-100">
          <Moon className="h-3 w-3 shrink-0 text-[#facc15]" />
          <span>{now ? getHijriDate(now) : "—"}</span>
        </div>
      </div>
    </Link>
  );
}
