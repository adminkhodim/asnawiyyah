"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus } from "lucide-react";

interface ManaqibSection {
  id: string;
  title: string;
  lines: { arabic?: string; latin?: string; translation?: string }[];
}

function parseManaqib(source: string): ManaqibSection[] {
  const fn = new Function(
    `${source}\nreturn typeof dataManaqib !== 'undefined' ? dataManaqib : [];`
  );
  const raw = fn();
  if (!Array.isArray(raw)) return [];

  return raw.map((entry: Record<string, unknown>, idx: number) => {
    const title = String(
      entry.title || entry.judul || `Bab ${idx + 1}`
    ) + (entry.subtitle ? ` — ${String(entry.subtitle)}` : "");
    const arr = (entry.paragraphs || entry.content || entry.verses || entry.ayat || entry.items || []) as unknown[];
    const lines: { arabic?: string; latin?: string; translation?: string }[] = Array.isArray(arr)
      ? arr.map((item) => {
          if (typeof item === "string") return { arabic: item };
          const obj = (item || {}) as Record<string, unknown>;
          return {
            arabic: obj.arab || obj.arabic ? String(obj.arab || obj.arabic) : undefined,
            latin: obj.latin || obj.transliterasi ? String(obj.latin || obj.transliterasi) : undefined,
            translation:
              obj.terjemah || obj.terjemahan || obj.translation || obj.arti
                ? String(obj.terjemah || obj.terjemahan || obj.translation || obj.arti)
                : undefined,
          };
        })
      : typeof entry.arabic === "string"
        ? [
            {
              arabic: entry.arabic,
              latin: entry.latin ? String(entry.latin) : undefined,
              translation: entry.translation ? String(entry.translation) : undefined,
            },
          ]
        : [];

    return { id: String(entry.id || `mq-${idx}`), title, lines };
  });
}

export default function ManaqibReaderPage() {
  const [sections, setSections] = useState<ManaqibSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [fontSize, setFontSize] = useState(22);

  useEffect(() => {
    let mounted = true;
    fetch("/data/data-manaqib.js")
      .then((res) => (res.ok ? res.text() : ""))
      .then((text) => {
        if (!mounted) return;
        if (text) {
          try {
            setSections(parseManaqib(text));
          } catch {
            setSections([]);
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/ibadah/wirid"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Wirid</span>
        </Link>

        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            aria-label="Perkecil teks Arab"
            onClick={() => setFontSize((s) => Math.max(16, s - 2))}
            className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="px-1 text-[10px] font-bold text-slate-600">
            {fontSize}px
          </span>
          <button
            type="button"
            aria-label="Perbesar teks Arab"
            onClick={() => setFontSize((s) => Math.min(34, s + 2))}
            className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 p-4 text-center text-white shadow-sm">
        <p className="font-[family-name:var(--font-arabic)] text-xl font-bold text-amber-200">
          مناقب الشيخ عبد القادر الجيلاني
        </p>
        <h1 className="mt-1 text-sm font-extrabold">
          Manaqib Syekh Abdul Qadir Al-Jailani
        </h1>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {sections.map((section, idx) => (
            <details
              key={section.id}
              open={idx === 0}
              className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 bg-slate-50 px-4 py-3 text-xs font-extrabold text-slate-800">
                <span>{section.title}</span>
                <span className="text-[10px] font-bold text-indigo-700 transition group-open:rotate-180">
                  ▼
                </span>
              </summary>
              <div className="space-y-4 p-4">
                {section.lines.map((line, i) => (
                  <div
                    key={i}
                    className="space-y-1.5 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                  >
                    {line.arabic && (
                      <p
                        dir="rtl"
                        style={{ fontSize: `${fontSize}px`, lineHeight: 2.05 }}
                        className="text-right font-[family-name:var(--font-arabic)] text-slate-900"
                      >
                        {line.arabic}
                      </p>
                    )}
                    {line.latin && (
                      <p className="text-[11px] italic leading-relaxed text-indigo-800">
                        {line.latin}
                      </p>
                    )}
                    {line.translation && (
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        {line.translation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
