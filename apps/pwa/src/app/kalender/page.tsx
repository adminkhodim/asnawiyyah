"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";

interface KegiatanItem {
  id: string;
  judul: string;
  waktu: string;
  deskripsi: string;
  tipe: string;
  urutan: number;
}

const HARI_PANJANG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const HARI_SINGKAT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"] as const;
const TIPE_TABS = ["Semua", "Harian", "Mingguan", "Bulanan", "Tahunan"] as const;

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

function getHijriDay(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      day: "numeric",
    }).format(date);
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

export default function KalenderPage() {
  const [today, setToday] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState<number>(2027);
  const [viewMonth, setViewMonth] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const [kegiatan, setKegiatan] = useState<KegiatanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tipeFilter, setTipeFilter] = useState<string>("Semua");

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
              urutan: Number(row.urutan ?? idx),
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
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(viewYear, viewMonth, d));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
  }, [viewYear, viewMonth]);

  const filteredKegiatan = useMemo(() => {
    if (tipeFilter === "Semua") return kegiatan;
    const key = tipeFilter.toLowerCase();
    return kegiatan.filter((item) => item.tipe === key);
  }, [kegiatan, tipeFilter]);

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

  function goToday() {
    const now = new Date();
    setToday(now);
    setSelectedDate(now);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  }

  const activeDate = selectedDate || today;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800 p-4 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-emerald-100">
                Kalender Masehi · Hijriyah · Pasaran
              </p>
              <h1 className="mt-0.5 text-lg font-extrabold tracking-tight">
                {activeDate
                  ? `${HARI_PANJANG[activeDate.getDay()]} ${getPasaran(activeDate)}, ${activeDate.getDate()} ${activeDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`
                  : "Kalender Pesantren"}
              </h1>
              {activeDate && (
                <p className="mt-0.5 text-xs font-semibold text-amber-200">
                  {getHijriFull(activeDate)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={goToday}
              className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-white/25"
            >
              Hari Ini
            </button>
          </div>
        </div>

        <div className="p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Bulan sebelumnya"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="text-center">
              <p className="text-xs font-extrabold capitalize text-slate-900">
                {monthLabel}
              </p>
              <p className="text-[10px] font-medium text-emerald-700">
                {getHijriMonthHeader(viewYear, viewMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Bulan berikutnya"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-bold text-slate-400">
            {HARI_SINGKAT.map((h, i) => (
              <div key={h} className={i === 0 ? "text-rose-500" : ""}>
                {h}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isToday = Boolean(today && isSameDay(cell, today));
              const isSelected = Boolean(
                selectedDate && isSameDay(cell, selectedDate)
              );
              const isSunday = cell.getDay() === 0;
              return (
                <button
                  key={cell.toISOString()}
                  type="button"
                  onClick={() => setSelectedDate(cell)}
                  className={`flex flex-col items-center justify-center rounded-xl py-1.5 transition ${
                    isSelected
                      ? "bg-emerald-700 text-white shadow-xs"
                      : isToday
                        ? "border border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`text-xs font-extrabold leading-none ${
                      !isSelected && isSunday ? "text-rose-600" : ""
                    }`}
                  >
                    {cell.getDate()}
                  </span>
                  <span
                    className={`mt-0.5 text-[9px] leading-none ${
                      isSelected ? "text-emerald-100" : "text-slate-400"
                    }`}
                  >
                    {getHijriDay(cell)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <CalendarDays className="h-4 w-4 text-emerald-700" />
            <span>Jadwal Kegiatan</span>
          </h2>
          <span className="text-[10px] font-bold text-slate-400">
            {filteredKegiatan.length} agenda
          </span>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {TIPE_TABS.map((tab) => {
            const active = tab === tipeFilter;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setTipeFilter(tab)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                  active
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredKegiatan.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Belum ada jadwal kegiatan untuk kategori ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredKegiatan.map((item) => (
              <div key={item.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
                    {item.tipe}
                  </span>
                  {item.waktu && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                      <Clock className="h-3 w-3" />
                      {item.waktu}
                    </span>
                  )}
                </div>
                <p className="text-xs font-extrabold text-slate-900">
                  {item.judul}
                </p>
                {item.deskripsi && (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    {item.deskripsi}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
