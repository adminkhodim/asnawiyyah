"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Minus, Plus } from "lucide-react";

interface SectionItem {
  id: string;
  title: string;
  lines: { arabic?: string; latin?: string; translation?: string }[];
}

const MODULE_META: Record<string, { title: string; arabic: string; file: string }> = {
  "maulid-dibai": {
    title: "Maulid Diba'i",
    arabic: "المولد الديبعي",
    file: "/data/data-maulid-dibai.js",
  },
  "qasidah-burdah": {
    title: "Qasidah Burdah",
    arabic: "قصيدة البردة",
    file: "/data/data-qasidah-burdah.js",
  },
  manaqib: {
    title: "Manaqib Syekh Abdul Qadir",
    arabic: "مناقب الشيخ عبد القادر",
    file: "/data/data-manaqib.js",
  },
  "tahlil-yasin": {
    title: "Tahlil & Yasin",
    arabic: "يس والتهليل",
    file: "/data/data-tahlil-yasin.js",
  },
};

function parseDataScript(source: string): SectionItem[] {
  const fn = new Function(
    `${source}\n` +
      `if (typeof maulidDibai !== 'undefined') return maulidDibai;\n` +
      `if (typeof qasidahBurdah !== 'undefined') return qasidahBurdah;\n` +
      `if (typeof dataManaqib !== 'undefined') return dataManaqib;\n` +
      `if (typeof dataTahlil !== 'undefined') {\n` +
      `  const out = [];\n` +
      `  if (typeof dataYasin !== 'undefined' && dataYasin) out.push(dataYasin);\n` +
      `  if (Array.isArray(dataTahlil)) out.push(...dataTahlil);\n` +
      `  return out;\n` +
      `}\n` +
      `return [];`
  );
  const raw = fn();
  if (!Array.isArray(raw)) return [];

  return raw.map((entry: Record<string, unknown>, idx: number) => {
    const title = String(entry.title || entry.judul || entry.name || `Bagian ${idx + 1}`);
    const lines: { arabic?: string; latin?: string; translation?: string }[] = [];

    const arr = (entry.content || entry.verses || entry.ayat || entry.items || entry.teks) as unknown;
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (typeof item === "string") {
          lines.push({ arabic: item });
        } else if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          lines.push({
            arabic: obj.arab || obj.arabic || obj.ar ? String(obj.arab || obj.arabic || obj.ar) : undefined,
            latin: obj.latin || obj.transliterasi ? String(obj.latin || obj.transliterasi) : undefined,
            translation:
              obj.terjemah || obj.terjemahan || obj.id || obj.translation || obj.arti
                ? String(obj.terjemah || obj.terjemahan || obj.id || obj.translation || obj.arti)
                : undefined,
          });
        }
      }
    } else if (typeof entry.arabic === "string" || typeof entry.arab === "string") {
      lines.push({
        arabic: String(entry.arabic || entry.arab || ""),
        latin: entry.latin ? String(entry.latin) : undefined,
        translation: entry.translation || entry.terjemahan ? String(entry.translation || entry.terjemahan) : undefined,
      });
    }

    return {
      id: String(entry.id || `sec-${idx}`),
      title,
      lines,
    };
  });
}

export default function IbadahReaderPage() {
  const params = useParams<{ modul: string }>();
  const slug = String(params?.modul || "");
  const meta = MODULE_META[slug];

  const [sections, setSections] = useState<SectionItem[]>([]);
  const [loading, setLoading] = useState(Boolean(meta));
  const [fontSize, setFontSize] = useState(22);

  useEffect(() => {
    if (!meta) return;
    let mounted = true;
    fetch(meta.file)
      .then((res) => (res.ok ? res.text() : ""))
      .then((text) => {
        if (!mounted) return;
        if (text) {
          try {
            setSections(parseDataScript(text));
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
  }, [meta]);

  if (!meta) {
    return (
      <div className="space-y-3">
        <Link
          href="/ibadah"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali</span>
        </Link>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-xs text-slate-500">
          Modul bacaan tidak ditemukan.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/ibadah"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Ibadah</span>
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

      <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-green-800 p-4 text-center text-white shadow-sm">
        <p className="font-[family-name:var(--font-arabic)] text-xl font-bold text-amber-200">
          {meta.arabic}
        </p>
        <h1 className="mt-1 text-sm font-extrabold">{meta.title}</h1>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : sections.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-xs text-slate-500">
          Data bacaan belum dapat dimuat.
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
                <span className="text-[10px] font-bold text-emerald-700 group-open:rotate-180 transition">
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
                      <p className="text-[11px] italic leading-relaxed text-emerald-800">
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
