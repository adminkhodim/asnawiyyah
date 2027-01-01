"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  Clock,
  Compass,
  HandHeart,
  Layers,
  ScrollText,
  Sparkles,
  ExternalLink,
  ChevronRight,
} from "lucide-react";

interface ScheduleRow {
  label: string;
  time: string;
  isMain: boolean;
}

const DEFAULT_SCHEDULE: ScheduleRow[] = [
  { label: "Imsak", time: "03:52", isMain: false },
  { label: "Subuh", time: "04:02", isMain: true },
  { label: "Terbit", time: "05:25", isMain: false },
  { label: "Dzuhur", time: "11:43", isMain: true },
  { label: "Ashar", time: "15:10", isMain: true },
  { label: "Maghrib", time: "17:58", isMain: true },
  { label: "Isya", time: "19:15", isMain: true },
];

type FeatureKey =
  | "quran"
  | "maulid"
  | "tahlil"
  | "wirid"
  | "sholat"
  | "kiblat"
  | "doa"
  | "tutorial";

const IBADAH_MENU: {
  key: FeatureKey;
  label: string;
  icon: typeof BookOpen;
  bg: string;
  color: string;
}[] = [
  { key: "quran", label: "Al-Qur'an", icon: BookOpen, bg: "bg-emerald-50", color: "text-emerald-700" },
  { key: "maulid", label: "Maulid", icon: Layers, bg: "bg-purple-50", color: "text-purple-600" },
  { key: "tahlil", label: "Tahlil & Yasin", icon: HandHeart, bg: "bg-blue-50", color: "text-blue-600" },
  { key: "wirid", label: "Wirid", icon: Sparkles, bg: "bg-indigo-50", color: "text-indigo-600" },
  { key: "sholat", label: "Jadwal Sholat", icon: Clock, bg: "bg-amber-50", color: "text-amber-600" },
  { key: "kiblat", label: "Arah Kiblat", icon: Compass, bg: "bg-teal-50", color: "text-teal-700" },
  { key: "doa", label: "Doa", icon: ScrollText, bg: "bg-orange-50", color: "text-orange-600" },
  { key: "tutorial", label: "Tutorial Ibadah", icon: BookOpenCheck, bg: "bg-emerald-50", color: "text-emerald-600" },
];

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

export default function IbadahPage() {
  const [active, setActive] = useState<FeatureKey | null>(null);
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
          { label: "Imsak", time: clean(t.Imsak, "03:52"), isMain: false },
          { label: "Subuh", time: clean(t.Fajr, "04:02"), isMain: true },
          { label: "Terbit", time: clean(t.Sunrise, "05:25"), isMain: false },
          { label: "Dzuhur", time: clean(t.Dhuhr, "11:43"), isMain: true },
          { label: "Ashar", time: clean(t.Asr, "15:10"), isMain: true },
          { label: "Maghrib", time: clean(t.Maghrib, "17:58"), isMain: true },
          { label: "Isya", time: clean(t.Isha, "19:15"), isMain: true },
        ]);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const next = now ? getNextMainPrayer(now, rows) : null;
  const activeMeta = IBADAH_MENU.find((m) => m.key === active);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white px-3.5 py-3 shadow-xs">
        <Link
          href="/"
          aria-label="Kembali ke Beranda"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="leading-tight">
          <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
            AMALIAH SANTRI
          </p>
          <h1 className="text-[14px] font-extrabold text-slate-900">
            Portal Ibadah &amp; Yaumiyyah
          </h1>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-4 text-white shadow-sm">
        <span className="inline-block rounded-full bg-[#facc15] px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-950">
          PANDUAN AMALIAH
        </span>
        <h2 className="mt-2 text-lg font-extrabold tracking-tight">
          Ibadah &amp; Dzikir Harian Santri
        </h2>
        <p className="mt-1 text-[11px] italic text-emerald-100">
          &ldquo;Basahilah Lidahmu dengan Dzikir dan Al-Qur&apos;an Setiap Saat&rdquo;
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-4 gap-x-2 gap-y-4">
          {IBADAH_MENU.map(({ key, label, icon: Icon, bg, color }) => {
            const isSelected = active === key;
            const iconBox = (
              <>
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${bg} ${color} ${
                    isSelected ? "ring-2 ring-[#0f7a46] ring-offset-1" : ""
                  }`}
                >
                  <Icon className="h-[22px] w-[22px]" />
                </span>
                <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-slate-700">
                  {label}
                </span>
              </>
            );

            if (key === "quran" || key === "maulid") {
              const targetHref =
                key === "quran" ? "/ibadah/quran" : "/ibadah/maulid";
              return (
                <Link
                  key={key}
                  href={targetHref}
                  className="flex flex-col items-center gap-1.5 text-center transition active:scale-95"
                >
                  {iconBox}
                </Link>
              );
            }

            return (
              <button
                key={key}
                type="button"
                onClick={() => setActive(key)}
                className="flex flex-col items-center gap-1.5 text-center transition active:scale-95"
              >
                {iconBox}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
            <BookOpen className="h-4 w-4 text-[#0f7a46]" />
            <span>{activeMeta ? activeMeta.label : "Pilih Fitur Ibadah"}</span>
          </h3>
          <span className="rounded-full bg-[#e6f6ee] px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#0f7a46]">
            AMALIAH
          </span>
        </div>

        {!active ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center text-[11px] italic text-slate-400">
            Klik salah satu menu ikon di atas untuk memilih amaliah dan jadwal.
          </div>
        ) : active === "sholat" ? (
          <div className="divide-y divide-slate-100">
            {rows.map((row) => {
              const isNext = next?.label === row.label;
              return (
                <div
                  key={row.label}
                  className={`flex items-center justify-between py-2 text-xs ${
                    isNext ? "font-extrabold text-[#0f7a46]" : "text-slate-700"
                  }`}
                >
                  <span>
                    {row.label}
                    {isNext && (
                      <span className="ml-2 rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-bold text-[#0f7a46]">
                        Berikutnya
                      </span>
                    )}
                  </span>
                  <span className="font-mono font-bold">{row.time} WIB</span>
                </div>
              );
            })}
          </div>
        ) : active === "quran" ? (
          <Link
            href="/ibadah/quran"
            className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-emerald-950"
          >
            <div>
              <p className="font-[family-name:var(--font-arabic)] text-base font-bold text-[#0f5c35]">
                القرآن الكريم
              </p>
              <p className="text-xs font-extrabold">
                Buka Al-Qur&apos;an Digital &amp; Qur&apos;an Pojok
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#0f7a46]" />
          </Link>
        ) : active === "maulid" ? (
          <div className="space-y-2">
            {[
              { slug: "maulid-dibai", title: "Maulid Diba'i", arabic: "المولد الديبعي" },
              { slug: "qasidah-burdah", title: "Qasidah Burdah", arabic: "قصيدة البردة" },
            ].map((m) => (
              <Link
                key={m.slug}
                href={`/ibadah/${m.slug}`}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 hover:border-emerald-200"
              >
                <div>
                  <p className="text-xs font-extrabold text-slate-900">{m.title}</p>
                  <p className="font-[family-name:var(--font-arabic)] text-xs text-[#0f7a46]">
                    {m.arabic}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        ) : active === "tahlil" ? (
          <Link
            href="/ibadah/tahlil-yasin"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 hover:border-emerald-200"
          >
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Surat Yasin &amp; Tahlil Lengkap
              </p>
              <p className="text-[11px] text-slate-500">
                Hadhrah Fatihah Masyayikh PPTQ Asnawiyyah
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </Link>
        ) : active === "wirid" ? (
          <Link
            href="/ibadah/manaqib"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 hover:border-emerald-200"
          >
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Manaqib Syekh Abdul Qadir Al-Jailani
              </p>
              <p className="text-[11px] text-slate-500">
                Kitab Al-Lujain ad-Dani (9 Bab / Fashl)
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </Link>
        ) : active === "kiblat" ? (
          <div className="rounded-xl bg-teal-50/70 p-3.5 text-xs text-teal-900">
            <p className="font-extrabold">Arah Kiblat Kab. Demak</p>
            <p className="mt-1 text-[11px] leading-relaxed">
              Sekitar <strong>294.5° Barat Laut</strong> (24.5° dari arah Barat ke Utara).
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 p-3.5 text-[11px] leading-relaxed text-slate-600">
            Konten {activeMeta?.label} lengkap akan disinkronkan pada pembaruan
            data amaliah berikutnya.
          </div>
        )}
      </section>
    </div>
  );
}
