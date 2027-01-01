"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Hourglass,
  ListChecks,
  Pencil,
  Plus,
  Printer,
  Repeat,
  RotateCcw,
  TrendingUp,
  X,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

export interface DetailStudentInfo {
  student_id: string;
  nis: string;
  name: string;
  gender?: string;
  program: string;
  halaqahName: string;
  muhafiz: string;
  juzSetCount: number;
  currentJuz: number;
  percent: number;
}

export function printStudentRapor(
  student: DetailStudentInfo,
  allLogs: DetailLogInfo[]
): void {
  const stLogs = allLogs.filter(
    (l) =>
      l.student_id === student.student_id ||
      (student.nis && l.nis === student.nis)
  );
  const firstNilai = stLogs[0]?.nilai || "MUMTAZ";
  const avgNilai = firstNilai.includes("MUMTAZ")
    ? "Mumtaz (A)"
    : firstNilai.includes("JAYYID_JIDDAN")
    ? "Jayyid Jiddan (B+)"
    : firstNilai.includes("JAYYID")
    ? "Jayyid (B)"
    : firstNilai;

  const isPutri = (student.gender || "").toUpperCase().startsWith("P");
  const genderLabel = isPutri
    ? "Perempuan (Santri Putri)"
    : "Laki-laki (Santri Putra)";
  const todayFormatted = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const rowsHtml =
    stLogs.length === 0
      ? `<tr><td colspan="7" style="text-align:center;padding:16px;color:#64748b;">Belum ada riwayat setoran tercatat.</td></tr>`
      : stLogs
          .slice(0, 35)
          .map(
            (l, idx) => `
          <tr>
            <td style="text-align:center;font-weight:700;">${idx + 1}</td>
            <td>
              <div style="font-weight:700;">${l.tanggal || "-"}</div>
              <div style="font-size:9px;color:#64748b;">${l.sesi || "-"}</div>
            </td>
            <td style="text-align:center;">
              <span style="display:inline-block;padding:2px 6px;border-radius:4px;font-size:9px;font-weight:700;background:${
                l.tipe === "ZIYADAH" ? "#ecfdf5" : "#fffbeb"
              };color:${l.tipe === "ZIYADAH" ? "#047857" : "#b45309"};border:1px solid ${
              l.tipe === "ZIYADAH" ? "#a7f3d0" : "#fde68a"
            };">${l.tipe}</span>
            </td>
            <td>
              <div style="font-weight:700;">Juz ${l.juz} &bull; ${l.surah}</div>
              <div style="font-size:9px;color:#64748b;">Halaman: ${
                l.halaman_list || "-"
              }</div>
            </td>
            <td style="text-align:center;font-weight:700;">${l.nilai}</td>
            <td style="text-align:center;">
              <span style="display:inline-block;padding:2px 6px;border-radius:4px;font-size:9px;font-weight:700;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;">${
                l.status_setoran || "LANJUT"
              }</span>
            </td>
            <td style="color:#475569;">-</td>
          </tr>`
          )
          .join("");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Kartu Mutaba'ah - ${student.name}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { margin: 0; color: #0f172a; font-size: 11px; }
    .kop { display: flex; align-items: center; gap: 14px; border-bottom: 3px double #047857; padding-bottom: 10px; margin-bottom: 12px; }
    .kop img { width: 52px; height: 52px; object-fit: contain; }
    .kop-text { flex: 1; text-align: center; }
    .kop-text h1 { margin: 0; font-size: 15px; font-weight: 800; color: #064e3b; letter-spacing: 0.3px; }
    .kop-text p { margin: 2px 0 0; font-size: 10px; color: #334155; }
    .title { text-align: center; margin-bottom: 12px; }
    .title h2 { margin: 0; font-size: 13px; font-weight: 800; letter-spacing: 0.5px; }
    .title span { font-size: 10px; color: #64748b; }
    .meta { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5px; }
    .meta td { padding: 3px 6px; vertical-align: top; }
    .meta .lbl { color: #64748b; width: 18%; }
    .meta .val { font-weight: 700; width: 32%; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; text-align: center; background: #f8fafc; }
    .kpi .k-lbl { font-size: 8.5px; font-weight: 800; color: #64748b; text-transform: uppercase; }
    .kpi .k-val { font-size: 13px; font-weight: 800; color: #047857; margin: 3px 0; }
    .kpi .k-sub { font-size: 9px; color: #64748b; }
    table.log { width: 100%; border-collapse: collapse; font-size: 10px; }
    table.log th, table.log td { border: 1px solid #cbd5e1; padding: 5px 6px; }
    table.log th { background: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: 9px; color: #334155; }
    .sign { display: flex; justify-content: space-between; margin-top: 26px; font-size: 10.5px; }
    .sign-box { width: 42%; text-align: center; }
    .sign-space { height: 54px; }
  </style>
</head>
<body>
  <div class="kop">
    <img src="${window.location.origin}/assets/img/logo-asnawiyyah.jpg" alt="Logo" />
    <div class="kop-text">
      <h1>PONDOK PESANTREN TAHFIDZUL QUR'AN ASNAWIYYAH</h1>
      <p style="font-weight:700;">Biro Pendidikan &amp; Pengasuhan Tahfidz Al-Qur'an</p>
      <p>Pilangwetan RT 03 / RW 01, Kebonagung, Kabupaten Demak, Jawa Tengah 59583</p>
    </div>
  </div>

  <div class="title">
    <h2>KARTU MUTABA'AH &amp; PROGRES SETORAN TAHFIDZ</h2>
    <span>Tahun Ajaran / Siklus Pembinaan Tahfidz 30 Juz</span>
  </div>

  <table class="meta">
    <tr>
      <td class="lbl">Nama Santri:</td><td class="val">${student.name}</td>
      <td class="lbl">Nomor Induk (NIS):</td><td class="val">${student.nis || "-"}</td>
    </tr>
    <tr>
      <td class="lbl">Kelompok Halaqah:</td><td class="val">${student.halaqahName}</td>
      <td class="lbl">Muhafiz Pembimbing:</td><td class="val">${student.muhafiz}</td>
    </tr>
    <tr>
      <td class="lbl">Program Kurikulum:</td><td class="val">${student.program}</td>
      <td class="lbl">Jenis Kelamin:</td><td class="val">${genderLabel}</td>
    </tr>
  </table>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="k-lbl">CAPAIAN ZIYADAH TERKINI</div>
      <div class="k-val">Juz ${student.currentJuz} (${student.percent}%)</div>
      <div class="k-sub">${student.percent}% dari 30 Juz</div>
    </div>
    <div class="kpi">
      <div class="k-lbl">RATA-RATA NILAI</div>
      <div class="k-val">${avgNilai}</div>
      <div class="k-sub">Kelancaran &amp; Makhraj</div>
    </div>
    <div class="kpi">
      <div class="k-lbl">TOTAL RIWAYAT SETORAN</div>
      <div class="k-val">${stLogs.length} Kali</div>
      <div class="k-sub">Ziyadah &amp; Muroja'ah</div>
    </div>
  </div>

  <table class="log">
    <thead>
      <tr>
        <th style="width:28px;">No</th>
        <th style="width:110px;">Waktu &amp; Sesi</th>
        <th style="width:82px;">Tipe Setoran</th>
        <th>Materi Setoran</th>
        <th style="width:72px;">Nilai</th>
        <th style="width:62px;">Status</th>
        <th style="width:90px;">Catatan Muhafiz</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="sign">
    <div class="sign-box">
      <div>Mengetahui,</div>
      <div>Muhafiz / Pembimbing Halaqah</div>
      <div class="sign-space"></div>
      <div style="font-weight:800;text-decoration:underline;">${student.muhafiz}</div>
      <div style="font-size:9.5px;color:#64748b;">Pembina Tahfidz</div>
    </div>
    <div class="sign-box">
      <div>Demak, ${todayFormatted}</div>
      <div>Pengasuh PPTQ Asnawiyyah</div>
      <div class="sign-space"></div>
      <div style="font-weight:800;text-decoration:underline;">Admin Utama / Pengasuh</div>
      <div style="font-size:9.5px;color:#64748b;">Pondok Pesantren Tahfidzul Qur'an</div>
    </div>
  </div>

  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 250); };
  </script>
</body>
</html>`;

  const w = window.open("", "_blank", "width=900,height=750");
  if (!w) {
    alert("Popup diblokir browser. Izinkan popup untuk mencetak rapor.");
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

export interface DetailLogInfo {
  log_id: string;
  student_id: string;
  nis: string;
  tanggal: string;
  sesi: string;
  tipe: string;
  juz: number;
  surah: string;
  halaman_list: string;
  total_halaman: number;
  nilai: string;
  muhafiz: string;
  status_setoran: string;
}

interface StudentTahfidzDetailModalProps {
  student: DetailStudentInfo | null;
  logs: DetailLogInfo[];
  onClose: () => void;
  onOpenCatat: (studentId: string, muhafiz: string) => void;
  onOpenTarget: () => void;
}

export function StudentTahfidzDetailModal({
  student,
  logs,
  onClose,
  onOpenCatat,
  onOpenTarget,
}: StudentTahfidzDetailModalProps) {
  const [activeTab, setActiveTab] = useState<1 | 2 | 3 | 4>(1);
  const [tipeFilter, setTipeFilter] = useState<"ALL" | "ZIYADAH" | "MURAJAAH">(
    "ALL"
  );
  const [historyFilter, setHistoryFilter] = useState<
    "ALL" | "ZIYADAH" | "SABQI" | "MANZIL" | "TASMI"
  >("ALL");
  const [historyView, setHistoryView] = useState<"card" | "table">("card");
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);

  interface PresensiRecord {
    id: string;
    tanggal: string;
    sesi: string;
    status: string;
    keterangan: string;
    pencatat: string;
  }

  const [presensiList, setPresensiList] = useState<PresensiRecord[]>([]);
  const [loadingPresensi, setLoadingPresensi] = useState(false);

  useEffect(() => {
    if (!student) return;
    let active = true;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const filterExpr = student.nis
      ? `student_id.eq.${student.student_id},nis.eq.${student.nis}`
      : `student_id.eq.${student.student_id}`;

    const id = requestAnimationFrame(() => {
      if (active) setLoadingPresensi(true);
    });

    supabase
      .from("tahfidz_presensi")
      .select("*")
      .or(filterExpr)
      .order("tanggal", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && Array.isArray(data)) {
          setPresensiList(
            data.map((p, idx) => ({
              id: String(p.id || p.presensi_id || `PRS-${idx}`),
              tanggal: String(p.tanggal || ""),
              sesi: String(p.sesi || "Pagi (Ba'da Subuh)"),
              status: String(p.status || "IZIN").toUpperCase(),
              keterangan: String(p.keterangan || ""),
              pencatat: String(p.pencatat || p.muhafiz || student.muhafiz || "-"),
            }))
          );
        } else {
          setPresensiList([]);
        }
        setLoadingPresensi(false);
      });

    return () => {
      active = false;
      cancelAnimationFrame(id);
    };
  }, [student]);

  const presensiSummary = useMemo(() => {
    const udzurItems = presensiList.filter((p) => p.status !== "HADIR");
    const sakit = udzurItems.filter((p) => p.status.includes("SAKIT")).length;
    const izinPulang = udzurItems.filter(
      (p) =>
        p.status.includes("IZIN") ||
        p.status.includes("PULANG") ||
        !p.status.includes("SAKIT")
    ).length;
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayRecord = udzurItems.find((p) => p.tanggal === todayStr);
    return {
      totalUdzur: udzurItems.length,
      sakit,
      izinPulang,
      udzurItems,
      todayRecord,
    };
  }, [presensiList]);

  const studentLogs = useMemo(() => {
    if (!student) return [];
    return logs.filter(
      (l) =>
        l.student_id === student.student_id ||
        (student.nis && l.nis === student.nis)
    );
  }, [student, logs]);

  const filteredLogs = useMemo(() => {
    if (tipeFilter === "ALL") return studentLogs;
    if (tipeFilter === "ZIYADAH") {
      return studentLogs.filter((l) => l.tipe === "ZIYADAH");
    }
    return studentLogs.filter((l) => l.tipe.includes("MURAJAAH"));
  }, [studentLogs, tipeFilter]);

  const tab2Logs = useMemo(() => {
    if (historyFilter === "ALL") return studentLogs;
    if (historyFilter === "ZIYADAH") {
      return studentLogs.filter((l) => l.tipe === "ZIYADAH");
    }
    if (historyFilter === "SABQI") {
      return studentLogs.filter((l) => l.tipe.includes("SABQI"));
    }
    if (historyFilter === "MANZIL") {
      return studentLogs.filter((l) => l.tipe.includes("MANZIL"));
    }
    return studentLogs.filter((l) => l.tipe.includes("TASMI"));
  }, [studentLogs, historyFilter]);

  const avgNilaiLabel = useMemo(() => {
    if (studentLogs.length === 0) return "-";
    const first = studentLogs[0]?.nilai || "MUMTAZ";
    if (first.includes("MUMTAZ")) return "Mumtaz (A)";
    if (first.includes("JAYYID_JIDDAN")) return "Jayyid Jiddan (B+)";
    if (first.includes("JAYYID")) return "Jayyid (B)";
    return first;
  }, [studentLogs]);

  const khatamAnalysis = useMemo(() => {
    if (!student) {
      return {
        donePages: 0,
        remPages: 600,
        remJuz: 30,
        ziyadahCount: 0,
        lulusPct: 100,
        pagesPerWeek: 1.8,
        pagesPerMonth: 8,
        s1Date: "-",
        s1Months: 0,
        s2Date: "-",
        s2Months: 0,
        s3Date: "-",
        s3Months: 0,
      };
    }

    const donePages = Math.min(
      600,
      Math.max(0, Math.round(student.juzSetCount * 20))
    );
    const remPages = Math.max(0, 600 - donePages);
    const remJuz = Math.max(0, Math.round(remPages / 20));

    const zLogs = studentLogs.filter((l) => l.tipe === "ZIYADAH");
    const lulusCount = zLogs.filter((l) => l.status_setoran !== "ULANG").length;
    const lulusPct =
      zLogs.length > 0 ? Math.round((lulusCount / zLogs.length) * 100) : 100;

    const totalZPages = zLogs.reduce((acc, l) => acc + l.total_halaman, 0);
    let spanWeeks = 1;
    if (zLogs.length >= 2) {
      const dates = zLogs
        .map((l) => new Date(l.tanggal).getTime())
        .filter((t) => !Number.isNaN(t));
      if (dates.length >= 2) {
        const minD = Math.min(...dates);
        const maxD = Math.max(...dates);
        spanWeeks = Math.max(1, Math.round((maxD - minD) / (7 * 86400 * 1000)));
      }
    }
    const pagesPerWeek =
      zLogs.length > 0
        ? Math.max(0.5, Number((totalZPages / spanWeeks).toFixed(1)))
        : 1.8;
    const pagesPerMonth = Math.max(1, Math.round(pagesPerWeek * 4.33));

    const formatEst = (ratePerWeek: number) => {
      if (remPages === 0) return { label: "Khatam 30 Juz", months: 0 };
      const weeks = remPages / Math.max(0.5, ratePerWeek);
      const months = Math.max(1, Math.round(weeks / 4.33));
      const d = new Date();
      d.setMonth(d.getMonth() + months);
      return {
        label: d.toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        }),
        months,
      };
    };

    const s1 = formatEst(pagesPerWeek);
    const s2 = formatEst(4);
    const s3 = formatEst(12);

    return {
      donePages,
      remPages,
      remJuz,
      ziyadahCount: zLogs.length,
      lulusPct,
      pagesPerWeek,
      pagesPerMonth,
      s1Date: s1.label,
      s1Months: s1.months,
      s2Date: s2.label,
      s2Months: s2.months,
      s3Date: s3.label,
      s3Months: s3.months,
    };
  }, [student, studentLogs]);

  const estimasiKhatam = khatamAnalysis.s1Date;

  const dailyStats = useMemo(() => {
    const dayLogs = filteredLogs.filter((l) => l.tanggal === selectedDate);
    const pages = dayLogs.reduce((acc, l) => acc + l.total_halaman, 0);
    return { count: dayLogs.length, pages };
  }, [filteredLogs, selectedDate]);

  const weeklyStats = useMemo(() => {
    const now = new Date();
    now.setDate(now.getDate() + weekOffset * 7);
    const day = now.getDay();
    const diffToMon = (day === 0 ? -6 : 1) - day;
    const start = new Date(now);
    start.setDate(now.getDate() + diffToMon);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    const wLogs = filteredLogs.filter((l) => {
      if (!l.tanggal) return false;
      const d = new Date(l.tanggal);
      return d >= start && d <= end;
    });
    const pages = wLogs.reduce((acc, l) => acc + l.total_halaman, 0);
    const pct = Math.min(100, Math.round((pages / 20) * 100));
    const label = `${start.getDate()} ${start.toLocaleDateString("id-ID", {
      month: "short",
    })}`;
    return { count: wLogs.length, pages, pct, label };
  }, [filteredLogs, weekOffset]);

  const monthlyStats = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthOffset);
    const year = d.getFullYear();
    const month = d.getMonth();
    const mLogs = filteredLogs.filter((l) => {
      if (!l.tanggal) return false;
      const ld = new Date(l.tanggal);
      return ld.getFullYear() === year && ld.getMonth() === month;
    });
    const pages = mLogs.reduce((acc, l) => acc + l.total_halaman, 0);
    const pct = Math.min(100, Math.round((pages / 80) * 100));
    const label = d.toLocaleDateString("id-ID", { month: "long" });
    return { count: mLogs.length, pages, pct, label };
  }, [filteredLogs, monthOffset]);

  if (!student) return null;

  const initials = student.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-sm font-extrabold text-white">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {student.name}
                </h3>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Ziyadah Aktif
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                NIS: {student.nis || "-"} &bull; {student.program} &bull;{" "}
                {student.halaqahName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => printStudentRapor(student, logs)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak Rapor</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-center dark:border-slate-800 dark:bg-slate-800/40">
              <span className="block text-[9px] font-extrabold tracking-wider text-slate-400 uppercase">
                CAPAIAN JUZ SEKARANG
              </span>
              <p className="mt-1 text-sm font-black text-emerald-600">
                Juz {student.currentJuz} ({student.percent}%)
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-center dark:border-slate-800 dark:bg-slate-800/40">
              <span className="block text-[9px] font-extrabold tracking-wider text-slate-400 uppercase">
                TOTAL JUZ DITEMPUH
              </span>
              <p className="mt-1 text-sm font-black text-amber-600">
                {Math.max(1, Math.round(student.juzSetCount))} Juz
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-center dark:border-slate-800 dark:bg-slate-800/40">
              <span className="block text-[9px] font-extrabold tracking-wider text-slate-400 uppercase">
                ESTIMASI KHATAM
              </span>
              <p className="mt-1 text-sm font-black text-slate-900 dark:text-white">
                {estimasiKhatam}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-center dark:border-slate-800 dark:bg-slate-800/40">
              <span className="block text-[9px] font-extrabold tracking-wider text-slate-400 uppercase">
                RATA-RATA NILAI
              </span>
              <p className="mt-1 text-sm font-black text-emerald-600">
                {avgNilaiLabel}
              </p>
            </div>
          </div>

          {/* Progress Hafalan 30 Juz */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-slate-700 dark:text-slate-300">
                Progress Hafalan 30 Juz
              </span>
              <span className="text-emerald-600">
                Juz {student.currentJuz} &bull; Progres{" "}
                {Math.max(1, Math.round(student.juzSetCount))}/30 Juz Kurikulum
                ({student.percent}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                style={{ width: `${student.percent}%` }}
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              />
            </div>
          </div>

          {/* Muroja'ah Sabqi & Manzil */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-200/60 bg-amber-100 text-amber-700">
                <RotateCcw className="h-3.5 w-3.5" />
              </div>
              <div>
                <span className="block text-[9px] font-bold tracking-wider text-amber-600 uppercase">
                  MUROJA&apos;AH SABQI (HAFALAN DEKAT)
                </span>
                <p className="mt-0.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  Juz {student.currentJuz} &bull; Halaman{" "}
                  {studentLogs[0]?.halaman_list || "1 - 1"}
                </p>
                <p className="text-[10px] text-slate-400">
                  Pengulangan hafalan dekat pada juz berjalan
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-200/60 bg-sky-100 text-sky-700">
                <Repeat className="h-3.5 w-3.5" />
              </div>
              <div>
                <span className="block text-[9px] font-bold tracking-wider text-sky-600 uppercase">
                  MUROJA&apos;AH MANZIL (PUTARAN SELURUH JUZ)
                </span>
                <p className="mt-0.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  Juz 1 Hlm 1 (Putaran Ke-1)
                </p>
                <p className="text-[10px] text-slate-400">
                  Rotasi berkala seluruh juz lama dari Juz 1
                </p>
              </div>
            </div>
          </div>

          {/* 4 Tabs Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 1, label: "1. Rekapitulasi", icon: ListChecks },
                  { id: 2, label: "2. Riwayat Setoran", icon: Clock },
                  { id: 3, label: "3. Estimasi Khatam", icon: Hourglass },
                  { id: 4, label: "4. Presensi & Udzur", icon: ClipboardCheck },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "bg-emerald-700 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/70 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <TrendingUp className="h-3 w-3" />
              <span>Analisis Realita vs Target</span>
            </span>
          </div>

          {/* TAB 1: REKAPITULASI REALITA VS TARGET (3 INDIKATOR) */}
          {activeTab === 1 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-100">
                    <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>REKAPITULASI REALITA VS TARGET (3 INDIKATOR)</span>
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Kalkulasi akurat halaman &amp; setoran riil berdasarkan
                    kalender interaktif
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {(["ALL", "ZIYADAH", "MURAJAAH"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTipeFilter(f)}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                        tipeFilter === f
                          ? "bg-emerald-700 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {f === "ALL"
                        ? "Semua"
                        : f === "ZIYADAH"
                        ? "Ziyadah"
                        : "Muroja'ah"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {/* Indikator 1: Capaian Harian */}
                <div className="space-y-2.5 rounded-2xl border-2 border-emerald-200 bg-white p-3.5 shadow-2xs dark:border-emerald-900/50 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-white">
                      <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                      Capaian Harian
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[9px] font-extrabold ${
                        dailyStats.count > 0
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {dailyStats.count > 0
                        ? `${dailyStats.count}x Setor`
                        : "Belum Ada Setoran"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDate(new Date().toISOString().slice(0, 10))
                      }
                      className="rounded-lg bg-slate-100 px-2 py-1 text-[9px] font-bold hover:bg-slate-200 dark:bg-slate-700"
                    >
                      Hari Ini
                    </button>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        1 Hlm (Z) &bull; 2 Hlm (M)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Realita:</span>
                      <span className="font-bold text-sky-600">
                        {dailyStats.pages} Hal ({dailyStats.count}x Setor)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Indikator 2: Capaian Pekan */}
                <div className="space-y-2.5 rounded-2xl border-2 border-sky-200 bg-white p-3.5 shadow-2xs dark:border-sky-900/50 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-white">
                      <Calendar className="h-3.5 w-3.5 text-sky-600" />
                      Capaian Pekan
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                      {weeklyStats.pct}% Capaian
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => setWeekOffset((w) => w - 1)}
                      className="rounded-lg bg-slate-100 p-1 hover:bg-slate-200 dark:bg-slate-700"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[10px] font-bold">
                      {weeklyStats.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWeekOffset((w) => w + 1)}
                      className="rounded-lg bg-slate-100 p-1 hover:bg-slate-200 dark:bg-slate-700"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekOffset(0)}
                      className="rounded-lg bg-slate-100 px-2 py-1 text-[9px] font-bold hover:bg-slate-200 dark:bg-slate-700"
                    >
                      Pekan Ini
                    </button>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        10 Hlm (Z) + 10 Hlm (M)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Realita:</span>
                      <span className="font-bold text-sky-600">
                        {weeklyStats.pages} Hal ({weeklyStats.count}x Setor)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Indikator 3: Capaian Bulan */}
                <div className="space-y-2.5 rounded-2xl border-2 border-purple-200 bg-white p-3.5 shadow-2xs dark:border-purple-900/50 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-white">
                      <Calendar className="h-3.5 w-3.5 text-purple-600" />
                      Capaian Bulan
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                      {monthlyStats.pct}% Capaian
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => setMonthOffset((m) => m - 1)}
                      className="rounded-lg bg-slate-100 p-1 hover:bg-slate-200 dark:bg-slate-700"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[10px] font-bold">
                      {monthlyStats.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMonthOffset((m) => m + 1)}
                      className="rounded-lg bg-slate-100 p-1 hover:bg-slate-200 dark:bg-slate-700"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthOffset(0)}
                      className="rounded-lg bg-slate-100 px-2 py-1 text-[9px] font-bold hover:bg-slate-200 dark:bg-slate-700"
                    >
                      Bulan Ini
                    </button>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        40 Hlm (Z) + 40 Hlm (M)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Realita:</span>
                      <span className="font-bold text-purple-600">
                        {monthlyStats.pages} Hal ({monthlyStats.count}x Setor)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RIWAYAT SETORAN */}
          {activeTab === 2 && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-extrabold text-slate-800 dark:text-white">
                    Riwayat Mutaba&apos;ah Setoran
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tab2Logs.length} Setoran
                  </span>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setHistoryView("card")}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                      historyView === "card"
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-500"
                    }`}
                  >
                    Kartu
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryView("table")}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                      historyView === "table"
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-500"
                    }`}
                  >
                    Tabel
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: "Semua" },
                    { id: "ZIYADAH", label: "Ziyadah" },
                    { id: "SABQI", label: "Sabqi" },
                    { id: "MANZIL", label: "Manzil" },
                    { id: "TASMI", label: "Tasmi'" },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setHistoryFilter(pill.id)}
                    className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
                      historyFilter === pill.id
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {tab2Logs.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-slate-400">
                  Belum ada riwayat setoran untuk filter ini.
                </p>
              ) : historyView === "card" ? (
                <div className="space-y-2.5">
                  {tab2Logs.map((l) => (
                    <div
                      key={l.log_id}
                      className="rounded-2xl border border-emerald-200/80 bg-white p-3.5 shadow-2xs dark:border-emerald-900/40 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            {l.tipe}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {l.tanggal}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-emerald-600">
                            {l.nilai}
                          </span>
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            ✓ {l.status_setoran}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="font-extrabold text-emerald-700 dark:text-emerald-400">
                          Juz {l.juz}{" "}
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            ({l.surah})
                          </span>
                        </p>
                        <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Hlm {l.halaman_list || "-"} ({l.total_halaman} Hlm)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-extrabold text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                        <th className="px-3 py-2.5">Tanggal</th>
                        <th className="px-3 py-2.5">Tipe</th>
                        <th className="px-3 py-2.5">Materi</th>
                        <th className="px-3 py-2.5">Halaman</th>
                        <th className="px-3 py-2.5">Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {tab2Logs.map((l) => (
                        <tr key={l.log_id}>
                          <td className="px-3 py-2.5 font-semibold">
                            {l.tanggal}
                          </td>
                          <td className="px-3 py-2.5">{l.tipe}</td>
                          <td className="px-3 py-2.5 font-bold">
                            Juz {l.juz} • {l.surah}
                          </td>
                          <td className="px-3 py-2.5">
                            {l.halaman_list} ({l.total_halaman} Hlm)
                          </td>
                          <td className="px-3 py-2.5 font-bold text-emerald-600">
                            {l.nilai}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ESTIMASI KHATAM */}
          {activeTab === 3 && (
            <div className="space-y-4 text-xs">
              {/* Emerald Projection Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-600 p-5 text-white shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase">
                        PROYEKSI BERDASARKAN TREN RIIL
                      </span>
                      <span className="rounded-full bg-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold">
                        Aktif Menghafal
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs text-emerald-100">
                      Perkiraan Waktu Khatam 30 Juz:
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-black">
                        {khatamAnalysis.s1Date}
                      </span>
                      {khatamAnalysis.s1Months > 0 && (
                        <span className="text-xs font-semibold text-emerald-100">
                          (&plusmn; {khatamAnalysis.s1Months} Bulan lagi)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-right backdrop-blur-xs">
                    <span className="block text-[9px] font-extrabold tracking-wider text-emerald-100 uppercase">
                      KECEPATAN HAFALAN
                    </span>
                    <p className="mt-1 text-lg font-black">
                      {khatamAnalysis.pagesPerWeek} Hal / Pekan
                    </p>
                    <p className="text-[10px] text-emerald-100">
                      {khatamAnalysis.pagesPerMonth} Hal / Bulan
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>
                      Milestone: {khatamAnalysis.donePages} dari 600 Halaman (30
                      Juz)
                    </span>
                    <span>
                      Sisa {khatamAnalysis.remPages} Halaman (
                      {khatamAnalysis.remJuz} Juz lagi)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      style={{
                        width: `${Math.max(
                          2,
                          Math.round((khatamAnalysis.donePages / 600) * 100)
                        )}%`,
                      }}
                      className="h-full rounded-full bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-500 uppercase">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                    TREN RIIL SETORAN
                  </span>
                  <p className="mt-1.5 text-sm font-black text-slate-900 dark:text-white">
                    {khatamAnalysis.pagesPerWeek} Hlm/Pekan{" "}
                    <span className="text-[11px] font-semibold text-slate-400">
                      ({khatamAnalysis.ziyadahCount}x setoran ziyadah)
                    </span>
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Berdasarkan log setoran ziyadah santri
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-500 uppercase">
                    <Award className="h-3.5 w-3.5 text-amber-500" />
                    TARGET SANTRI
                  </span>
                  <p className="mt-1.5 text-sm font-black text-amber-600">
                    4 Hlm/Pekan{" "}
                    <span className="text-[11px] font-semibold text-slate-400">
                      (16 Hlm/Bulan)
                    </span>
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Target pekanan yang ditetapkan
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-500 uppercase">
                    <Award className="h-3.5 w-3.5 text-purple-600" />
                    STATUS KELANCARAN
                  </span>
                  <p className="mt-1.5 text-sm font-black text-purple-600">
                    {khatamAnalysis.lulusPct}% Lulus{" "}
                    <span className="text-[11px] font-semibold text-slate-400">
                      ({avgNilaiLabel})
                    </span>
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Tingkat kelulusan setoran ziyadah
                  </p>
                </div>
              </div>

              {/* Simulasi Skenario Waktu Selesai (Khatam) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-extrabold text-slate-800 dark:text-white">
                    Simulasi Skenario Waktu Selesai (Khatam)
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    Standar 20 Hlm / Juz
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                    <p className="text-[10px] font-extrabold text-emerald-700">
                      Skenario 1: Tren Riil Saat Ini
                    </p>
                    <p className="mt-1 text-xs font-black text-slate-900 dark:text-white">
                      {khatamAnalysis.s1Date}{" "}
                      <span className="font-semibold text-slate-500">
                        (&plusmn; {khatamAnalysis.s1Months} Bulan lagi)
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Mengikuti laju setoran saat ini
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
                    <p className="text-[10px] font-extrabold text-amber-700">
                      Skenario 2: Target Santri
                    </p>
                    <p className="mt-1 text-xs font-black text-slate-900 dark:text-white">
                      {khatamAnalysis.s2Date}{" "}
                      <span className="font-semibold text-slate-500">
                        (&plusmn; {khatamAnalysis.s2Months} Bulan lagi)
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Jika konsisten sesuai target pekanan
                    </p>
                  </div>

                  <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-3 dark:border-purple-900/50 dark:bg-purple-950/30">
                    <p className="text-[10px] font-extrabold text-purple-700">
                      Skenario 3: Akselerasi (1 Lembar / Hari)
                    </p>
                    <p className="mt-1 text-xs font-black text-slate-900 dark:text-white">
                      {khatamAnalysis.s3Date}{" "}
                      <span className="font-semibold text-slate-500">
                        (&plusmn; {khatamAnalysis.s3Months} Bulan lagi)
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      12 halaman per pekan (6 hari aktif)
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-2.5 text-[11px] text-slate-600 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-slate-300">
                Estimasi dihitung dari sisa halaman menuju 30 juz (600 halaman).
                Istiqomah dan muroja&apos;ah berkala sangat menentukan ketepatan
                capaian.
              </div>
            </div>
          )}

          {/* TAB 4: PRESENSI & UDZUR */}
          {activeTab === 4 && (
            <div className="space-y-4 text-xs">
              {/* Status Presensi Hari Ini */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div>
                  <span className="block text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                    STATUS PRESENSI HARI INI
                  </span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${
                        presensiSummary.todayRecord
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {presensiSummary.todayRecord
                        ? `Udzur: ${presensiSummary.todayRecord.status}`
                        : "Hadir Istiqomah"}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {new Date().toLocaleDateString("id-ID", {
                        weekday: "long",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 italic">
                  {presensiSummary.todayRecord
                    ? presensiSummary.todayRecord.keterangan ||
                      "Tercatat udzur hari ini."
                    : "Alhamdulillah, santri hadir halaqah hari ini tanpa catatan udzur"}
                </p>
              </div>

              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-center dark:border-slate-800 dark:bg-slate-800/40">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase">
                    TOTAL UDZUR
                  </span>
                  <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">
                    {loadingPresensi ? "..." : presensiSummary.totalUdzur}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Tercatat di Database
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-200 bg-rose-50/30 p-3.5 text-center dark:border-rose-900/40 dark:bg-rose-950/20">
                  <span className="text-[10px] font-extrabold text-rose-600 uppercase">
                    SAKIT
                  </span>
                  <p className="mt-1 text-xl font-black text-rose-600">
                    {loadingPresensi ? "..." : presensiSummary.sakit}
                  </p>
                  <p className="text-[10px] text-slate-400">Kali Izin Sakit</p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/30 p-3.5 text-center dark:border-amber-900/40 dark:bg-amber-950/20">
                  <span className="text-[10px] font-extrabold text-amber-600 uppercase">
                    IZIN / PULANG
                  </span>
                  <p className="mt-1 text-xl font-black text-amber-600">
                    {loadingPresensi ? "..." : presensiSummary.izinPulang}
                  </p>
                  <p className="text-[10px] text-slate-400">Izin / Keperluan</p>
                </div>
              </div>

              {/* Log Riwayat Udzur & Ketidakhadiran */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-white">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    Log Riwayat Udzur &amp; Ketidakhadiran
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {presensiSummary.udzurItems.length} Catatan
                  </span>
                </div>

                {loadingPresensi ? (
                  <p className="py-6 text-center text-slate-400">
                    Memuat data presensi...
                  </p>
                ) : presensiSummary.udzurItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-slate-400 dark:border-slate-800">
                    Belum ada catatan udzur atau ketidakhadiran untuk santri
                    ini.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {presensiSummary.udzurItems.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
                              {p.status}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-white">
                              {p.tanggal
                                ? new Date(p.tanggal).toLocaleDateString(
                                    "id-ID",
                                    {
                                      weekday: "long",
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    }
                                  )
                                : "-"}
                            </span>
                          </div>
                          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Sesi {p.sesi}
                          </span>
                        </div>

                        <div className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                          <span className="block text-[9px] font-extrabold tracking-wider text-slate-400 uppercase">
                            KETERANGAN / ALASAN UDZUR:
                          </span>
                          <p className="mt-0.5 text-[11px] text-slate-600 italic dark:text-slate-300">
                            {p.keterangan || "Tidak ada catatan tambahan"}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                          <span>
                            Pencatat:{" "}
                            <strong className="text-slate-600 dark:text-slate-300">
                              {p.pencatat}
                            </strong>
                          </span>
                          <span>{student.halaqahName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-3.5 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCatat(student.student_id, student.muhafiz);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>+ Setor Baru</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTarget();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Target</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
