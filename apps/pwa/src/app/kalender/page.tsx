"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Info, Plus, Settings } from "lucide-react";

interface KegiatanItem {
  id: string;
  judul: string;
  waktu: string;
  deskripsi: string;
  tipe: string;
}

const HARI_PANJANG = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const HARI_HEADER = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"] as const;
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicDigits(num: string): string {
  return num.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

function getPasaran(date: Date): string {
  const utcDays = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
  const idx = (((utcDays + 3) % 5) + 5) % 5;
  return PASARAN[idx];
}

function getHijriFull(date: Date): string {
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

function getHijriDayArabic(date: Date): string {
  try {
    const d = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
    }).format(date);
    return toArabicDigits(d);
  } catch {
    return "";
  }
}

function getHijriMonthHeader(year: number, month: number): string {
  try {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);
    const fmt = new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      month: "long",
      year: "numeric",
    });
    const a = fmt.format(start);
    const b = fmt.format(end);
    return a === b ? a : `${a.split(" ")[0]} - ${b}`;
  } catch {
    return "";
  }
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

type AgendaTab = "agenda" | "haribesar" | "puasa";

export default function KalenderPage() {
  const [today, setToday] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState(2027);
  const [viewMonth, setViewMonth] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tab, setTab] = useState<AgendaTab>("agenda");
  const [kegiatan, setKegiatan] = useState<KegiatanItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    setToday(now);
    setSelectedDate(now);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  }, []);

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(
      `${sbUrl}/rest/v1/jadwal_kegiatan?status=eq.Aktif&order=urutan.asc&limit=60`,
      {
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
        },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setKegiatan(
            list.map((row: Record<string, unknown>, idx: number) => ({
              id: String(row.id || `keg-${idx}`),
              judul: String(
                row.judul || row.nama_kegiatan || row.kegiatan || "Kegiatan Santri"
              ),
              waktu: String(row.waktu || row.jam || row.tanggal || "").trim(),
              deskripsi: String(row.deskripsi || row.keterangan || "").trim(),
              tipe: String(row.tipe || "harian").trim().toLowerCase(),
            }))
          );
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

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const cells: { date: Date; outside: boolean }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({
        date: new Date(viewYear, viewMonth - 1, prevMonthDays - i),
        outside: true,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(viewYear, viewMonth, d), outside: false });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (firstDay + daysInMonth) + 1;
      cells.push({
        date: new Date(viewYear, viewMonth + 1, nextDay),
        outside: true,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      }),
    [viewYear, viewMonth]
  );

  const activeItems = useMemo(() => {
    if (tab === "haribesar") {
      return kegiatan.filter(
        (k) => k.tipe === "tahunan" || k.tipe === "bulanan"
      );
    }
    if (tab === "puasa") {
      return kegiatan.filter((k) =>
        k.judul.toLowerCase().includes("puasa")
      );
    }
    return kegiatan.filter(
      (k) => k.tipe === "harian" || k.tipe === "mingguan"
    );
  }, [kegiatan, tab]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const activeDate = selectedDate || today;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      <div className="flex items-center justify-between gap-2 bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] px-4 py-3.5 text-white">
        <div className="leading-tight">
          <h1 className="text-[15px] font-extrabold tracking-tight">
            {activeDate
              ? `${HARI_PANJANG[activeDate.getDay()]} ${getPasaran(activeDate)}, ${activeDate.getDate()} ${activeDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`
              : "Kalender Pesantren"}
          </h1>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-100">
            {activeDate ? getHijriFull(activeDate) : "—"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Informasi Kalender"
            onClick={() => {
              const now = new Date();
              setToday(now);
              setSelectedDate(now);
              setViewYear(now.getFullYear());
              setViewMonth(now.getMonth());
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Pengaturan Kalender"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="px-3 pb-3 pt-3.5">
        <div className="mb-3 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Bulan sebelumnya"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center leading-tight">
            <p className="text-sm font-extrabold capitalize text-slate-900">
              {monthLabel}
            </p>
            <p className="text-[10px] font-bold text-[#0f7a46]">
              {getHijriMonthHeader(viewYear, viewMonth)}
            </p>
          </div>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Bulan berikutnya"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-1.5 grid grid-cols-7 border-b border-slate-100 pb-1.5 text-center text-[10px] font-bold text-slate-500">
          {HARI_HEADER.map((h, i) => (
            <div key={h} className={i === 0 ? "text-rose-600" : ""}>
              {h}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {calendarCells.map(({ date, outside }) => {
            const isSelected = Boolean(
              selectedDate && isSameDay(date, selectedDate)
            );
            const isToday = Boolean(today && isSameDay(date, today));
            const isSunday = date.getDay() === 0;
            const pasaran = getPasaran(date);
            const dow = date.getDay();
            const isFasting = dow === 1 || dow === 4;
            const isSpecial = date.getDate() === 1 && !outside;

            return (
              <button
                key={date.toISOString()}
                type="button"
                onClick={() => setSelectedDate(date)}
                className={`relative flex flex-col items-center rounded-lg px-0.5 py-1 transition ${
                  outside
                    ? "opacity-25"
                    : isSelected
                      ? "border-[1.5px] border-[#0f7a46] bg-emerald-50/70"
                      : isToday
                        ? "border border-emerald-300 bg-emerald-50/40"
                        : "hover:bg-slate-50"
                }`}
              >
                <span className="self-start pl-1 text-[8px] font-medium leading-none text-slate-400">
                  {getHijriDayArabic(date)}
                </span>
                <span
                  className={`text-[12px] font-extrabold leading-tight ${
                    isSelected
                      ? "text-[#0f7a46]"
                      : isSunday
                        ? "text-rose-600"
                        : "text-slate-800"
                  }`}
                >
                  {date.getDate()}
                </span>
                <span className="text-[8px] font-medium leading-tight text-slate-400">
                  {pasaran}
                </span>
                <div className="mt-0.5 flex h-1 items-center gap-0.5">
                  {isSpecial && (
                    <span className="h-1 w-1 rounded-full bg-emerald-600" />
                  )}
                  {isFasting && !outside && (
                    <span className="h-1 w-1 rounded-full bg-amber-400" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex border-b border-slate-100 text-[11px] font-bold">
          {[
            { key: "agenda" as const, label: "Agenda Saya" },
            { key: "haribesar" as const, label: "Hari Besar" },
            { key: "puasa" as const, label: "Puasa" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex-1 pb-2 text-center transition ${
                tab === item.key
                  ? "border-b-2 border-[#0f7a46] text-[#0f7a46]"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-extrabold text-slate-800">
                Agenda{" "}
                {activeDate
                  ? `${HARI_PANJANG[activeDate.getDay()]} ${getPasaran(activeDate)}, ${activeDate.getDate()} ${activeDate.toLocaleDateString("id-ID", { month: "long" })}`
                  : ""}
              </p>
              <span className="rounded-full bg-[#e6f6ee] px-1.5 py-0.5 text-[9px] font-extrabold text-[#0f7a46]">
                {activeItems.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-[#0f7a46]"
            >
              <Plus className="h-3 w-3" />
              <span>Tambah</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600"
            >
              <span className="font-extrabold text-amber-500">G</span>
              <span>Sync Google</span>
            </button>
          </div>

          {loading ? (
            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
          ) : activeItems.length === 0 ? (
            <p className="py-3 text-center text-[11px] text-slate-400">
              Belum ada agenda untuk tab ini.
            </p>
          ) : (
            <div className="space-y-2">
              {activeItems.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-slate-800">
                      {item.judul}
                    </p>
                    <span className="shrink-0 rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-bold capitalize text-[#0f7a46]">
                      {item.tipe}
                    </span>
                  </div>
                  {(item.waktu || item.deskripsi) && (
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                      {item.waktu ? `${item.waktu} · ` : ""}
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
