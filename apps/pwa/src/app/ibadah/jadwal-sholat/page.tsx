"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Copy } from "lucide-react";

const CITIES = [
  { name: "Kab. Demak (PPTQ Asnawiyyah)", lat: -6.8944, lng: 110.6383 },
  { name: "Kota Semarang", lat: -6.9667, lng: 110.4167 },
  { name: "Kab. Kudus", lat: -6.8048, lng: 110.8405 },
  { name: "Kab. Jepara", lat: -6.5888, lng: 110.6684 },
  { name: "Kota Surakarta", lat: -7.5755, lng: 110.8243 },
  { name: "Kota Surabaya", lat: -7.2575, lng: 112.7521 },
  { name: "DKI Jakarta", lat: -6.2088, lng: 106.8456 },
  { name: "Kota Bandung", lat: -6.9175, lng: 107.6191 },
  { name: "DI Yogyakarta", lat: -7.7956, lng: 110.3695 },
  { name: "Kota Makassar", lat: -5.1477, lng: 119.4327 },
  { name: "Kota Medan", lat: 3.5952, lng: 98.6722 },
] as const;

interface TimeSlot {
  label: string;
  time: string;
  isMain: boolean;
}

const DEFAULT_SLOTS: TimeSlot[] = [
  { label: "Imsak", time: "03:52", isMain: false },
  { label: "Subuh", time: "04:02", isMain: true },
  { label: "Terbit", time: "05:25", isMain: false },
  { label: "Dhuha", time: "05:50", isMain: false },
  { label: "Zuhur", time: "11:43", isMain: true },
  { label: "Ashar", time: "15:10", isMain: true },
  { label: "Maghrib", time: "17:58", isMain: true },
  { label: "Isya'", time: "19:15", isMain: true },
];

function getNextMain(now: Date, slots: TimeSlot[]) {
  const main = slots.filter((s) => s.isMain);
  for (const s of main) {
    const [h, m] = s.time.split(":").map(Number);
    const t = new Date(now);
    t.setHours(h, m, 0, 0);
    if (t.getTime() > now.getTime()) {
      return { label: s.label, time: s.time, diffMs: t.getTime() - now.getTime() };
    }
  }
  const first = main[0];
  const [h, m] = first.time.split(":").map(Number);
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  t.setHours(h, m, 0, 0);
  return { label: first.label, time: first.time, diffMs: t.getTime() - now.getTime() };
}

function fmtDiff(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(
    Math.floor((sec % 3600) / 60)
  ).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

export default function JadwalSholatPage() {
  const [cityIdx, setCityIdx] = useState(0);
  const [targetDate, setTargetDate] = useState<Date>(() => new Date());
  const [now, setNow] = useState<Date | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>(DEFAULT_SLOTS);
  const [copied, setCopied] = useState(false);

  const city = CITIES[cityIdx] || CITIES[0];

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let mounted = true;
    const dd = String(targetDate.getDate()).padStart(2, "0");
    const mm = String(targetDate.getMonth() + 1).padStart(2, "0");
    const yyyy = targetDate.getFullYear();

    fetch(
      `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${city.lat}&longitude=${city.lng}&method=20`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const t = json?.data?.timings;
        if (!mounted || !t) return;
        const clean = (v: string, f: string) => String(v || "").split(" ")[0] || f;
        setSlots([
          { label: "Imsak", time: clean(t.Imsak, "03:52"), isMain: false },
          { label: "Subuh", time: clean(t.Fajr, "04:02"), isMain: true },
          { label: "Terbit", time: clean(t.Sunrise, "05:25"), isMain: false },
          { label: "Dhuha", time: "05:50", isMain: false },
          { label: "Zuhur", time: clean(t.Dhuhr, "11:43"), isMain: true },
          { label: "Ashar", time: clean(t.Asr, "15:10"), isMain: true },
          { label: "Maghrib", time: clean(t.Maghrib, "17:58"), isMain: true },
          { label: "Isya'", time: clean(t.Isha, "19:15"), isMain: true },
        ]);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [city.lat, city.lng, targetDate]);

  const next = now ? getNextMain(now, slots) : null;

  async function handleCopy() {
    const text = `Jadwal Sholat ${city.name}\n` + slots.map((s) => `${s.label}: ${s.time} WIB`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  }

  function shiftDay(delta: number) {
    setTargetDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + delta);
      return d;
    });
  }

  return (
    <div className="space-y-3.5">
      <div className="space-y-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/ibadah"
              aria-label="Kembali ke Portal Ibadah"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
            <div className="leading-tight">
              <span className="inline-block rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[8px] font-extrabold uppercase text-[#0f7a46]">
                FALAKIYAH NU
              </span>
              <h1 className="text-sm font-bold text-slate-800">Jadwal Sholat</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-600"
          >
            <Copy className="h-3 w-3" />
            <span>{copied ? "Disalin" : "Salin"}</span>
          </button>
        </div>

        <select
          value={cityIdx}
          onChange={(e) => setCityIdx(Number(e.target.value))}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none"
        >
          {CITIES.map((c, i) => (
            <option key={c.name} value={i}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <section className="rounded-3xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-md">
        <span className="inline-block rounded-full bg-[#facc15] px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-950">
          WAKTU TERDEKAT
        </span>
        <div className="mt-2 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold">
              {next ? `${next.label} ${next.time} WIB` : "Zuhur 11:43 WIB"}
            </h2>
            <p className="text-[11px] text-emerald-100">
              {targetDate.toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          {next && (
            <div className="rounded-xl bg-black/25 px-2.5 py-1.5 font-mono text-xs font-bold text-amber-200">
              {fmtDiff(next.diffMs)}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-white/15 pt-2.5">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold"
          >
            <ChevronLeft className="h-3 w-3" />
            <span>Kemarin</span>
          </button>
          <button
            type="button"
            onClick={() => setTargetDate(new Date())}
            className="rounded-lg bg-white/20 px-3 py-1 text-[10px] font-bold"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => shiftDay(1)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold"
          >
            <span>Besok</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        {slots.map((s) => {
          const isActive = next?.label === s.label;
          return (
            <div
              key={s.label}
              className={`rounded-2xl border p-3 ${
                isActive
                  ? "border-emerald-300 bg-[#e6f6ee]"
                  : "border-slate-100 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-slate-600">{s.label}</p>
                {isActive && (
                  <span className="rounded-full bg-[#0f7a46] px-1.5 py-0.5 text-[8px] font-extrabold text-white">
                    Aktif
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-sm font-extrabold text-slate-900">
                {s.time} WIB
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
