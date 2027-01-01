"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Download,
  Lock,
  RefreshCw,
  Sun,
  Volume2,
} from "lucide-react";

interface MiniTime {
  label: string;
  time: string;
}

const DEFAULT_MINI_TIMES: MiniTime[] = [
  { label: "Subuh", time: "04:02" },
  { label: "Dzuhur", time: "11:43" },
  { label: "Ashar", time: "15:10" },
  { label: "Maghrib", time: "17:58" },
  { label: "Isya", time: "19:15" },
];

export default function PengaturanPage() {
  const [portalOpen, setPortalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [azanEnabled, setAzanEnabled] = useState(true);
  const [location, setLocation] = useState("Kab. Demak (PPTQ Asnawiyyah)");
  const [azanRegular, setAzanRegular] = useState("Makkah Al-Mukarramah");
  const [azanSubuh, setAzanSubuh] = useState("Subuh Abu Hazim (Tatswib Subuh)");
  const [times, setTimes] = useState<MiniTime[]>(DEFAULT_MINI_TIMES);
  const [cacheMsg, setCacheMsg] = useState("");
  const [azanMsg, setAzanMsg] = useState("");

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
        const clean = (v: string, f: string) =>
          String(v || "").split(" ")[0] || f;
        setTimes([
          { label: "Subuh", time: clean(t.Fajr, "04:02") },
          { label: "Dzuhur", time: clean(t.Dhuhr, "11:43") },
          { label: "Ashar", time: clean(t.Asr, "15:10") },
          { label: "Maghrib", time: clean(t.Maghrib, "17:58") },
          { label: "Isya", time: clean(t.Isha, "19:15") },
        ]);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  async function handleClearCache() {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setCacheMsg("Cache offline berhasil dibersihkan.");
    } catch {
      setCacheMsg("Gagal membersihkan cache.");
    }
    setTimeout(() => setCacheMsg(""), 2500);
  }

  return (
    <div className="space-y-3.5">
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setPortalOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
            <Lock className="h-3.5 w-3.5 text-[#0f7a46]" />
            <Briefcase className="h-3.5 w-3.5 text-amber-500" />
            <span>Pintu Akses Resmi</span>
          </span>
          {portalOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {portalOpen && (
          <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs">
            <a
              href="https://admin.asnawiyyah.or.id"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-800"
            >
              <span>Portal Admin &amp; Asatidz</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </a>
            <a
              href="https://psb.asnawiyyah.or.id"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-800"
            >
              <span>Portal PSB 2027/2028</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </a>
            <a
              href="https://www.asnawiyyah.or.id"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-800"
            >
              <span>Website Publik</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </a>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleClearCache}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Bersihkan Cache</span>
              </button>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0f7a46]">
                <Download className="h-3 w-3" />
                PWA Siap Pasang
              </span>
            </div>
            {cacheMsg && (
              <p className="text-[10px] font-semibold text-[#0f7a46]">
                {cacheMsg}
              </p>
            )}
          </div>
        )}
      </div>

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Tampilan Aplikasi</span>
        </h2>
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
              <Sun className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-slate-800">
                Mode Tampilan
              </p>
              <p className="text-[10px] text-slate-500">
                {darkMode ? "Mode Gelap (Dark)" : "Mode Terang (Light)"}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            onClick={() => setDarkMode((d) => !d)}
            className={`relative h-6 w-11 rounded-full transition ${
              darkMode ? "bg-[#0f7a46]" : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                darkMode ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Lokasi &amp; Jadwal Shalat</span>
        </h2>
        <div>
          <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Pilih Kota / Kab. Lokasi Anda
          </label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#0f7a46]"
          >
            <option>Kab. Demak (PPTQ Asnawiyyah)</option>
            <option>Kota Semarang</option>
            <option>Kab. Kudus</option>
            <option>Kab. Jepara</option>
            <option>Kab. Grobogan</option>
          </select>
        </div>
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {times.map((t, idx) => (
            <div
              key={t.label}
              className={`rounded-xl px-1 py-2 text-center ${
                idx === 0
                  ? "border border-emerald-200 bg-[#e6f6ee] text-[#0f5c35]"
                  : "border border-slate-100 bg-slate-50 text-slate-700"
              }`}
            >
              <p className="text-[9px] font-semibold text-slate-500">
                {t.label}
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-extrabold">
                {t.time}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Notifikasi</span>
        </h2>

        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Bell className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-slate-800">
                Pengingat Azan &amp; Shalat
              </p>
              <p className="text-[10px] text-slate-500">
                Bunyikan pengingat saat masuk waktu shalat
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={azanEnabled}
            onClick={() => setAzanEnabled((a) => !a)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              azanEnabled ? "bg-[#0f7a46]" : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                azanEnabled ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <div className="space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold text-slate-700">
                Lantunan Azan Reguler:
              </span>
              <span className="text-[9px] text-slate-400">
                Dzuhur, Ashar, Maghrib, Isya&apos;
              </span>
            </div>
            <select
              value={azanRegular}
              onChange={(e) => setAzanRegular(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0f7a46]"
            >
              <option>Makkah Al-Mukarramah</option>
              <option>Madinah Al-Munawwarah</option>
              <option>Mesir (Al-Azhar)</option>
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold text-slate-700">
                Khusus Waktu Subuh:
              </span>
              <span className="text-[9px] font-bold text-amber-600">
                Ada Tatswib Subuh
              </span>
            </div>
            <select
              value={azanSubuh}
              onChange={(e) => setAzanSubuh(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0f7a46]"
            >
              <option>Subuh Abu Hazim (Tatswib Subuh)</option>
              <option>Subuh Makkah Al-Mukarramah</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
          <span className="text-[10px] font-semibold text-amber-600">
            Mode: Suara &amp; Spanduk Aplikasi
          </span>
          <button
            type="button"
            onClick={() => {
              setAzanMsg(`Simulasi bunyi azan: ${azanRegular}`);
              setTimeout(() => setAzanMsg(""), 2500);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-[#0f5c35] shadow-xs hover:bg-emerald-50"
          >
            <Volume2 className="h-3 w-3" />
            <span>Tes Bunyi Azan</span>
          </button>
        </div>
        {azanMsg && (
          <p className="text-[10px] font-semibold text-[#0f7a46]">{azanMsg}</p>
        )}
      </section>
    </div>
  );
}
