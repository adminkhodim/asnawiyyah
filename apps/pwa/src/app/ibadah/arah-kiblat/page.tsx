"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Compass, LocateFixed } from "lucide-react";

const CITIES = [
  { name: "Kab. Demak (PPTQ Asnawiyyah)", deg: 294.48, km: "8.333" },
  { name: "Kota Semarang", deg: 294.52, km: "8.312" },
  { name: "Kab. Kudus", deg: 294.42, km: "8.352" },
  { name: "Kab. Jepara", deg: 294.44, km: "8.340" },
  { name: "DKI Jakarta", deg: 295.15, km: "7.920" },
  { name: "Kota Surabaya", deg: 294.03, km: "8.525" },
] as const;

export default function ArahKiblatPage() {
  const [cityIdx, setCityIdx] = useState(0);
  const [heading, setHeading] = useState<number>(0);
  const [sensorMsg, setSensorMsg] = useState("");

  const city = CITIES[cityIdx] || CITIES[0];
  const relativeAngle = (city.deg - heading + 360) % 360;

  function enableCompass() {
    if (typeof window === "undefined") return;
    const handler = (e: DeviceOrientationEvent) => {
      if (typeof e.alpha === "number") {
        setHeading(Math.round(360 - e.alpha));
      }
    };
    window.addEventListener("deviceorientation", handler, true);
    setSensorMsg("Sensor kompas diaktifkan.");
  }

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #0c7062 0%, #053e36 100%)",
      }}
      className="space-y-5 rounded-3xl p-4 text-white shadow-md"
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/ibadah"
          aria-label="Kembali ke Portal Ibadah"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-sm font-extrabold">Arah Kiblat</h1>
        <button
          type="button"
          onClick={enableCompass}
          aria-label="Perbarui Kompas"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"
        >
          <LocateFixed className="h-4 w-4" />
        </button>
      </div>

      <select
        value={cityIdx}
        onChange={(e) => setCityIdx(Number(e.target.value))}
        className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white outline-none"
      >
        {CITIES.map((c, i) => (
          <option key={c.name} value={i} className="text-slate-900">
            {c.name}
          </option>
        ))}
      </select>

      <div className="space-y-1 text-center">
        <p className="text-[11px] text-emerald-100">
          Derajat Sudut Kiblat dari Utara
        </p>
        <p className="text-4xl font-black tracking-tight">{city.deg}°</p>
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold text-amber-200">
          Arahkan {Math.round(relativeAngle)}° dari posisi ponsel
        </span>
      </div>

      <div className="relative mx-auto flex h-52 w-52 items-center justify-center rounded-full border-4 border-white/25 bg-white/5">
        <span className="absolute top-2 text-xs font-extrabold text-amber-300">
          U
        </span>
        <span className="absolute right-3 text-xs font-bold text-white/70">
          T
        </span>
        <span className="absolute bottom-2 text-xs font-bold text-white/70">
          S
        </span>
        <span className="absolute left-3 text-xs font-bold text-white/70">
          B
        </span>
        <div
          style={{ transform: `rotate(${relativeAngle}deg)` }}
          className="transition-transform duration-300"
        >
          <Compass className="h-16 w-16 text-amber-300" />
        </div>
      </div>

      <div className="space-y-2 text-center">
        <p className="text-[11px] text-emerald-100">
          Jarak lurus ke Masjidil Haram: <strong>{city.km} km</strong>
        </p>
        <button
          type="button"
          onClick={enableCompass}
          className="w-full rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#053e36] shadow"
        >
          Sinkronkan Sensor Kompas
        </button>
        {sensorMsg && (
          <p className="text-[10px] font-semibold text-amber-200">
            {sensorMsg}
          </p>
        )}
      </div>
    </div>
  );
}
