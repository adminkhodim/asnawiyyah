"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlignLeft, ArrowLeft, Languages, Pause, Play } from "lucide-react";

interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
}

interface SurahDetail {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  arti: string;
  audioFull?: Record<string, string>;
  ayat: AyatItem[];
}

export default function SurahReaderPage() {
  const params = useParams<{ nomor: string }>();
  const nomor = String(params?.nomor || "1");

  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLatin, setShowLatin] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch(`https://equran.id/api/v2/surat/${encodeURIComponent(nomor)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!mounted) return;
        if (json?.data) setSurah(json.data);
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
  }, [nomor]);

  function toggleAudio() {
    if (!surah?.audioFull) return;
    const url =
      surah.audioFull["05"] ||
      surah.audioFull["01"] ||
      Object.values(surah.audioFull)[0];
    if (!url) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(url);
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

  return (
    <div className="space-y-3.5">
      <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/ibadah/quran"
            aria-label="Kembali ke Daftar Surah"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <div className="min-w-0 leading-tight">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              {surah ? `${surah.arti} • ${surah.jumlahAyat} Ayat` : "Memuat..."}
            </p>
            <h1 className="truncate text-base font-bold text-slate-800">
              {surah ? surah.namaLatin : `Surah ${nomor}`}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setShowLatin((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition ${
              showLatin
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <Languages className="h-3 w-3" />
            <span>{showLatin ? "Sembunyikan Latin" : "Tampilkan Latin"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition ${
              showTranslation
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <AlignLeft className="h-3 w-3" />
            <span>
              {showTranslation ? "Sembunyikan Terjemah" : "Tampilkan Terjemah"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleAudio}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white shadow-xs hover:bg-emerald-700"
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
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : !surah ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-6 text-center text-xs text-slate-500">
          Surah tidak dapat dimuat.
        </div>
      ) : (
        <div className="space-y-3">
          {surah.ayat.map((a) => (
            <article
              key={a.nomorAyat}
              className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700">
                  {a.nomorAyat}
                </span>
                <p
                  dir="rtl"
                  className="flex-1 text-right font-[family-name:var(--font-arabic)] text-2xl leading-[2.4] text-slate-900"
                >
                  {a.teksArab}
                </p>
              </div>

              {(showLatin || showTranslation) && (
                <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                  {showLatin && (
                    <p className="text-[11px] italic leading-relaxed text-emerald-700">
                      {a.teksLatin}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      {a.teksIndonesia}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
