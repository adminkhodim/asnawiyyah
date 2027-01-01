"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Info,
  Plus,
  Settings,
  Trash2,
  X,
} from "lucide-react";

interface PersonalNote {
  id: string;
  dateKey: string;
  title: string;
  time?: string;
  desc?: string;
}

const STORAGE_KEY = "asnawiyyah_kalender_notes";

const HARI_PANJANG = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const HARI_HEADER = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"] as const;
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

const HARI_BESAR_LIST = [
  { title: "1 Muharram 1448 H", desc: "Tahun Baru Islam", badge: "Hari Besar" },
  { title: "12 Rabiul Awal 1448 H", desc: "Maulid Nabi Muhammad SAW", badge: "Hari Besar" },
  { title: "27 Rajab 1448 H", desc: "Isra Mi'raj Nabi Muhammad SAW", badge: "Hari Besar" },
  { title: "1 Syawal 1448 H", desc: "Hari Raya Idul Fitri", badge: "Hari Besar" },
] as const;

const PUASA_LIST = [
  { title: "Puasa Senin & Kamis", desc: "Sunnah mingguan setiap Senin dan Kamis", badge: "Sunnah" },
  { title: "Puasa Ayyamul Bidh", desc: "Tanggal 13, 14, 15 setiap bulan Hijriyah", badge: "Sunnah" },
] as const;

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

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

type KalenderTab = "agenda" | "haribesar" | "puasa";

export default function KalenderPage() {
  const [today, setToday] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState(2027);
  const [viewMonth, setViewMonth] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tab, setTab] = useState<KalenderTab>("agenda");

  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showSyncBox, setShowSyncBox] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteTime, setNoteTime] = useState("");
  const [noteDesc, setNoteDesc] = useState("");

  useEffect(() => {
    const now = new Date();
    setToday(now);
    setSelectedDate(now);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setNotes(parsed);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  function persistNotes(next: PersonalNote[]) {
    setNotes(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !activeDate) return;
    const newNote: PersonalNote = {
      id: `${Date.now()}`,
      dateKey: toDateKey(activeDate),
      title: noteTitle.trim(),
      time: noteTime.trim() || undefined,
      desc: noteDesc.trim() || undefined,
    };
    persistNotes([newNote, ...notes]);
    setNoteTitle("");
    setNoteTime("");
    setNoteDesc("");
    setShowAddForm(false);
  }

  function handleDeleteNote(id: string) {
    persistNotes(notes.filter((n) => n.id !== id));
  }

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
  const activeKey = activeDate ? toDateKey(activeDate) : "";
  const activeNotes = notes.filter((n) => n.dateKey === activeKey);

  const googleEventUrl = useMemo(() => {
    if (!activeDate) return "https://calendar.google.com";
    const ymd = toDateKey(activeDate).replace(/-/g, "");
    const title = encodeURIComponent(
      activeNotes[0]?.title || "Agenda PPTQ Asnawiyyah"
    );
    const details = encodeURIComponent(
      activeNotes[0]?.desc ||
        `${HARI_PANJANG[activeDate.getDay()]} ${getPasaran(activeDate)} • ${getHijriFull(activeDate)}`
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${ymd}/${ymd}&details=${details}`;
  }, [activeDate, activeNotes]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      <div className="flex items-center justify-between gap-2 bg-gradient-to-br from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] px-4 py-3 text-white">
        <div className="leading-tight">
          <h1 className="text-base font-extrabold tracking-tight">
            {activeDate
              ? `${HARI_PANJANG[activeDate.getDay()]} ${getPasaran(activeDate)}, ${activeDate.getDate()} ${activeDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`
              : "Kalender Pesantren"}
          </h1>
          <p className="mt-0.5 text-xs font-semibold text-emerald-100">
            {activeDate ? getHijriFull(activeDate) : "—"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Kembali ke Hari Ini"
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
            aria-label="Sync Google Calendar"
            onClick={() => setShowSyncBox((s) => !s)}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="px-2.5 pb-3 pt-2.5">
        <div className="mb-2 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Bulan sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>
          <div className="text-center leading-tight">
            <p className="text-base font-extrabold capitalize text-slate-900">
              {monthLabel}
            </p>
            <p className="text-[11px] font-bold text-[#0f7a46]">
              {getHijriMonthHeader(viewYear, viewMonth)}
            </p>
          </div>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Bulan berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <ChevronRight className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="mb-1 grid grid-cols-7 border-b border-slate-100 pb-1 text-center text-[11px] font-extrabold text-slate-600">
          {HARI_HEADER.map((h, i) => (
            <div key={h} className={i === 0 ? "text-rose-600" : ""}>
              {h}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-0.5">
          {calendarCells.map(({ date, outside }) => {
            const isSelected = Boolean(
              selectedDate && isSameDay(date, selectedDate)
            );
            const isToday = Boolean(today && isSameDay(date, today));
            const isSunday = date.getDay() === 0;
            const pasaran = getPasaran(date);
            const dow = date.getDay();
            const isFasting = dow === 1 || dow === 4;
            const hasNote = notes.some((n) => n.dateKey === toDateKey(date));

            return (
              <button
                key={date.toISOString()}
                type="button"
                onClick={() => setSelectedDate(date)}
                className={`relative flex flex-col items-center rounded-lg px-0.5 py-1 transition ${
                  outside
                    ? "opacity-25"
                    : isSelected
                      ? "border-2 border-[#0f7a46] bg-emerald-50/80"
                      : isToday
                        ? "border border-emerald-400 bg-emerald-50/40"
                        : "hover:bg-slate-50"
                }`}
              >
                <span className="self-start pl-1 text-[9.5px] font-semibold leading-none text-slate-500">
                  {getHijriDayArabic(date)}
                </span>
                <span
                  className={`text-sm font-extrabold leading-tight ${
                    isSelected
                      ? "text-[#0f7a46]"
                      : isSunday
                        ? "text-rose-600"
                        : "text-slate-900"
                  }`}
                >
                  {date.getDate()}
                </span>
                <span className="text-[9.5px] font-semibold leading-tight text-slate-600">
                  {pasaran}
                </span>
                <div className="mt-0.5 flex h-1 items-center gap-0.5">
                  {hasNote && (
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
          {tab === "agenda" && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-extrabold text-slate-800">
                    Catatan{" "}
                    {activeDate
                      ? `${HARI_PANJANG[activeDate.getDay()]} ${getPasaran(activeDate)}, ${activeDate.getDate()} ${activeDate.toLocaleDateString("id-ID", { month: "long" })}`
                      : ""}
                  </p>
                  {activeNotes.length > 0 && (
                    <span className="rounded-full bg-[#e6f6ee] px-1.5 py-0.5 text-[9px] font-extrabold text-[#0f7a46]">
                      {activeNotes.length}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm((v) => !v);
                      setShowSyncBox(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-[#0f7a46] hover:bg-emerald-50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tambah</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSyncBox((v) => !v);
                      setShowAddForm(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                  >
                    <span className="font-extrabold text-amber-500">G</span>
                    <span>Sync Google</span>
                  </button>
                </div>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleAddNote}
                  className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-extrabold text-[#0f5c35]">
                      Tambah Catatan Baru
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Judul catatan / agenda *"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0f7a46]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={noteTime}
                      onChange={(e) => setNoteTime(e.target.value)}
                      placeholder="Jam (mis. 08:00)"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0f7a46]"
                    />
                    <input
                      type="text"
                      value={noteDesc}
                      onChange={(e) => setNoteDesc(e.target.value)}
                      placeholder="Keterangan singkat"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0f7a46]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#0f5c35] py-1.5 text-xs font-bold text-white hover:bg-[#0a3f25]"
                  >
                    Simpan Catatan
                  </button>
                </form>
              )}

              {showSyncBox && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-extrabold text-slate-800">
                      Sinkronisasi Google Calendar
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowSyncBox(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <a
                      href={googleEventUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0f5c35] px-3 py-2 text-[11px] font-bold text-white"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      <span>Tambahkan Tanggal Ini ke Google Calendar</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://www.asnawiyyah.or.id/kalender.ics"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700"
                    >
                      <Download className="h-3.5 w-3.5 text-[#0f7a46]" />
                      <span>Unduh / Langganan Kalender (.ics)</span>
                    </a>
                  </div>
                </div>
              )}

              {activeNotes.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-4 text-center text-[11px] text-slate-400">
                  Belum ada catatan pribadi pada tanggal ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeNotes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold text-slate-800">
                          {n.title}
                        </p>
                        {(n.time || n.desc) && (
                          <p className="text-[10px] text-slate-500">
                            {n.time ? `${n.time} · ` : ""}
                            {n.desc}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label="Hapus catatan"
                        onClick={() => handleDeleteNote(n.id)}
                        className="shrink-0 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "haribesar" && (
            <div className="space-y-2">
              {HARI_BESAR_LIST.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                >
                  <div>
                    <p className="text-[11px] font-extrabold text-slate-800">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-500">{item.desc}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[9px] font-bold text-[#0f7a46]">
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          )}

          {tab === "puasa" && (
            <div className="space-y-2">
              {PUASA_LIST.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                >
                  <div>
                    <p className="text-[11px] font-extrabold text-slate-800">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-500">{item.desc}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
