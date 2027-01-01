"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlignLeft, ArrowLeft, ArrowUp, Languages, Pause, Play } from "lucide-react";

export type TahlilTab = "tahlil" | "yasin" | "doa";

interface LineItem {
  arab?: string;
  latin?: string;
  terjemah?: string;
}

interface TahlilEntry {
  id: string;
  no: number;
  title: string;
  lines: LineItem[];
}

function parseTahlilScript(source: string): {
  tahlil: TahlilEntry[];
  yasin: TahlilEntry | null;
} {
  const fn = new Function(
    `${source}\nreturn { tahlil: typeof dataTahlil !== 'undefined' ? dataTahlil : [], yasin: typeof dataYasin !== 'undefined' ? dataYasin : null };`
  );
  const res = fn() as { tahlil: Record<string, unknown>[]; yasin: Record<string, unknown> | null };

  const normalize = (entry: Record<string, unknown>, idx: number): TahlilEntry => {
    const no = Number(entry.no || entry.id || idx + 1);
    const title = String(
      entry.title || entry.judul || (no >= 22 ? `Doa Tahlil • Bagian ${no - 21}` : `Bacaan ke-${no}`)
    );

    if (typeof entry.arabic === "string" || typeof entry.arab === "string") {
      return {
        id: String(entry.id || `t-${no}-${idx}`),
        no,
        title,
        lines: [
          {
            arab: String(entry.arabic || entry.arab || ""),
            latin: entry.latin ? String(entry.latin) : undefined,
            terjemah:
              entry.translation || entry.terjemahan || entry.terjemah
                ? String(entry.translation || entry.terjemahan || entry.terjemah)
                : undefined,
          },
        ],
      };
    }

    const arr = (entry.ayahs || entry.content || entry.verses || entry.ayat || entry.items || []) as unknown[];
    const lines: LineItem[] = Array.isArray(arr)
      ? arr.map((it) => {
          if (typeof it === "string") return { arab: it };
          const o = (it || {}) as Record<string, unknown>;
          const rawArab = o.arab || o.arabic ? String(o.arab || o.arabic) : "";
          const cleanArab = rawArab.replace(/<[^>]+>/g, "").trim();
          return {
            arab: cleanArab || undefined,
            latin: o.latin || o.transliterasi ? String(o.latin || o.transliterasi) : undefined,
            terjemah:
              o.terjemah || o.terjemahan || o.translation || o.arti || o.id
                ? String(o.terjemah || o.terjemahan || o.translation || o.arti || o.id)
                : undefined,
          };
        })
      : [];

    return {
      id: String(entry.id || `t-${no}-${idx}`),
      no,
      title,
      lines,
    };
  };

  return {
    tahlil: Array.isArray(res.tahlil) ? res.tahlil.map(normalize) : [],
    yasin: res.yasin ? normalize(res.yasin, 0) : null,
  };
}

export function TahlilYasinView({ activeTab }: { activeTab: TahlilTab }) {
  const [tahlilList, setTahlilList] = useState<TahlilEntry[]>([]);
  const [yasinData, setYasinData] = useState<TahlilEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLatin, setShowLatin] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/data/data-tahlil-yasin.js")
      .then((res) => (res.ok ? res.text() : ""))
      .then((text) => {
        if (!mounted) return;
        if (text) {
          try {
            const parsed = parseTahlilScript(text);
            setTahlilList(parsed.tahlil);
            setYasinData(parsed.yasin);
          } catch {
            // Ignore parse error
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  function toggleYasinAudio() {
    if (!audioRef.current) {
      audioRef.current = new Audio(
        "https://equran.nos.wjv-1.neo.id/audio-full/Misyari-Rasyid-Al-Afasi/036.mp3"
      );
      audioRef.current.onended = () => setPlaying(false);
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setPlaying(true);
    }
  }

  const mainTahlil = tahlilList.filter((item) => item.no <= 21);
  const doaItems = tahlilList.filter((item) => item.no >= 22);

  const badgeText =
    activeTab === "tahlil"
      ? "AMALIAH NU"
      : activeTab === "yasin"
        ? "MAKKIYAH • 83 AYAT"
        : "DOA & MUNAJAT";
  const headerTitle =
    activeTab === "tahlil"
      ? "Susunan Tahlil Lengkap"
      : activeTab === "yasin"
        ? "Surat Yasin (83 Ayat)"
        : "Doa Tahlil & Arwah";

  const activeEntries =
    activeTab === "tahlil"
      ? mainTahlil
      : activeTab === "doa"
        ? doaItems.length > 0
          ? doaItems
          : tahlilList.slice(-4)
        : yasinData
          ? [yasinData]
          : [];

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
        <Link
          href="/ibadah"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ArrowLeft className="h-3.5 w-3.5" />
          </span>
          <span>Kembali</span>
        </Link>
        <div className="text-right leading-tight">
          <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-blue-800">
            {badgeText}
          </span>
          <h1 className="mt-0.5 text-sm font-bold text-slate-800">
            {headerTitle}
          </h1>
        </div>
      </div>

      <div className="flex gap-1 rounded-2xl bg-slate-100 p-1">
        {[
          { key: "tahlil" as const, href: "/ibadah/tahlil-yasin/tahlil", label: "Susunan Tahlil" },
          { key: "yasin" as const, href: "/ibadah/tahlil-yasin/yasin", label: "Surat Yasin" },
          { key: "doa" as const, href: "/ibadah/tahlil-yasin/doa-arwah", label: "Doa Arwah" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`flex-1 rounded-xl py-2 text-center text-[11px] font-bold transition ${
              activeTab === t.key
                ? "bg-white text-blue-800 shadow-sm"
                : "text-slate-500"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setShowLatin((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-bold transition ${
            showLatin
              ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
              : "border border-slate-200 bg-white text-slate-600"
          }`}
        >
          <Languages className="h-3 w-3" />
          <span>{showLatin ? "Sembunyikan Latin" : "Tampilkan Latin"}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowTranslation((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-bold transition ${
            showTranslation
              ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
              : "border border-slate-200 bg-white text-slate-600"
          }`}
        >
          <AlignLeft className="h-3 w-3" />
          <span>
            {showTranslation ? "Sembunyikan Terjemah" : "Tampilkan Terjemah"}
          </span>
        </button>
        {activeTab === "yasin" && (
          <button
            type="button"
            onClick={toggleYasinAudio}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white"
          >
            {playing ? (
              <>
                <Pause className="h-3 w-3" />
                <span>Jeda Murottal</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                <span>Putar Murottal</span>
              </>
            )}
          </button>
        )}
      </div>

      {activeTab === "tahlil" && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5">
          <div>
            <p className="text-xs font-extrabold text-blue-950">
              Susunan Bacaan Tahlil Nahdlatul Ulama
            </p>
            <p className="text-[10px] text-blue-700">
              Hadhrah Fatihah Masyayikh &amp; Sanad PPTQ Asnawiyyah
            </p>
          </div>
          <Link
            href="/ibadah/tahlil-yasin/yasin"
            className="shrink-0 rounded-xl bg-blue-600 px-3 py-1.5 text-[10px] font-bold text-white"
          >
            Baca Yasin
          </Link>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {activeEntries.map((entry) => (
            <article
              key={entry.id}
              className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[10px] font-extrabold text-blue-700">
                  {entry.no}
                </span>
                <h2 className="text-xs font-extrabold text-slate-800">
                  {entry.title}
                </h2>
              </div>
              <div className="space-y-3">
                {entry.lines.map((line, i) => (
                  <div
                    key={i}
                    className="space-y-1.5 border-b border-slate-50 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    {line.arab && (
                      <p
                        dir="rtl"
                        className="text-right font-[family-name:var(--font-arabic)] text-xl leading-[2.3] text-slate-900"
                      >
                        {line.arab}
                      </p>
                    )}
                    {showLatin && line.latin && (
                      <p className="text-[11px] italic leading-relaxed text-blue-800">
                        {line.latin}
                      </p>
                    )}
                    {showTranslation && line.terjemah && (
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        {line.terjemah}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Kembali ke Atas</span>
          </button>
        </div>
      )}
    </div>
  );
}
