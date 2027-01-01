"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Layers,
  PieChart,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface JournalLog {
  log_id: string;
  student_id: string;
  student_name: string;
  nis: string;
  gender: string;
  program: string;
  tanggal: string;
  sesi: string;
  tipe: string;
  juz: number;
  surah: string;
  halaman_list: string;
  total_halaman: number;
  nilai: string;
  muhafiz: string;
  halaqah_name: string;
  status_setoran: string;
  catatan: string;
}

type PeriodMode =
  | "ALL"
  | "TODAY"
  | "YESTERDAY"
  | "7D"
  | "30D"
  | "MONTH"
  | "YEAR"
  | "CUSTOM_DATE";

const INDO_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const PAGE_SIZE = 50;

function isZiyadahTipe(tipe: string): boolean {
  return tipe.toUpperCase().includes("ZIYADAH");
}

function isMurajaahTipe(tipe: string): boolean {
  const t = tipe.toUpperCase();
  return t.includes("MURAJA") || t.includes("MUROJA");
}

function isTasmiTipe(tipe: string): boolean {
  return tipe.toUpperCase().includes("TASMI");
}

function isPutriGender(gender: string): boolean {
  const g = gender.trim().toUpperCase();
  return g === "P" || g === "PUTRI" || g === "PEREMPUAN" || g === "AKHWAT";
}

function formatTipeShort(tipe: string): string {
  const t = tipe.toUpperCase();
  if (t.includes("SABQI")) return "Sabqi";
  if (t.includes("MANZIL")) return "Manzil";
  if (t.includes("MURAJA") || t.includes("MUROJA")) return "Muroja'ah";
  if (t.includes("TASMI")) return "Tasmi'";
  return "Ziyadah";
}

function formatDateIndoShort(dateStr: string): string {
  if (!dateStr) return "-";
  const clean = dateStr.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return dateStr;
  const yr = Number(parts[0]);
  const mo = Number(parts[1]) - 1;
  const da = Number(parts[2]);
  if (Number.isNaN(yr) || Number.isNaN(mo) || Number.isNaN(da) || !INDO_MONTHS_SHORT[mo]) {
    return dateStr;
  }
  return `${da} ${INDO_MONTHS_SHORT[mo]} ${yr}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getPeriodLabel(mode: PeriodMode, customDate: string): string {
  switch (mode) {
    case "TODAY":
      return "Hari Ini (GMT+07)";
    case "YESTERDAY":
      return "Kemarin";
    case "7D":
      return "7 Hari Terakhir";
    case "30D":
      return "30 Hari Terakhir";
    case "MONTH":
      return "Bulan Ini";
    case "YEAR":
      return "Tahun Ini";
    case "CUSTOM_DATE":
      return customDate ? formatDateIndoShort(customDate) : "Tanggal Spesifik";
    default:
      return "Semua Waktu (Supabase)";
  }
}

export default function EvaluasiTahfidzPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [logs, setLogs] = useState<JournalLog[]>([]);
  const [halaqahs, setHalaqahs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [periodMode, setPeriodMode] = useState<PeriodMode>("ALL");
  const [customDate, setCustomDate] = useState("");
  const [tipeFilter, setTipeFilter] = useState("ALL");
  const [nilaiFilter, setNilaiFilter] = useState("ALL");
  const [halaqahFilter, setHalaqahFilter] = useState("ALL");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [detailLog, setDetailLog] = useState<JournalLog | null>(null);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    []
  );

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [hlRes, stRes] = await Promise.all([
        supabase
          .from("tahfidz_halaqah")
          .select("nama_halaqah, muhafiz, student_ids"),
        supabase.from("students").select("student_id, nis, gender, program"),
      ]);

      const allLogRows: Record<string, unknown>[] = [];
      let logOffset = 0;
      while (true) {
        const { data: chunk, error: chunkErr } = await supabase
          .from("tahfidz_logs")
          .select("*")
          .order("tanggal", { ascending: false })
          .range(logOffset, logOffset + 999);
        if (chunkErr || !Array.isArray(chunk) || chunk.length === 0) break;
        allLogRows.push(...(chunk as Record<string, unknown>[]));
        if (chunk.length < 1000) break;
        logOffset += 1000;
      }

      const studentMeta = new Map<string, { gender: string; program: string }>();
      if (!stRes.error && Array.isArray(stRes.data)) {
        for (const s of stRes.data) {
          const meta = {
            gender: String(s.gender || "L").toUpperCase(),
            program: String(s.program || "Tahfidz"),
          };
          if (s.student_id) studentMeta.set(String(s.student_id).trim(), meta);
          if (s.nis) studentMeta.set(String(s.nis).trim(), meta);
        }
      }

      const halaqahByStudent = new Map<string, string>();
      const halaqahNames: string[] = [];

      if (!hlRes.error && Array.isArray(hlRes.data)) {
        for (const h of hlRes.data) {
          const hName = String(
            h.nama_halaqah || `Halaqah ${h.muhafiz || ""}`
          ).trim();
          if (hName) halaqahNames.push(hName);
          const ids = Array.isArray(h.student_ids)
            ? h.student_ids
            : typeof h.student_ids === "string"
            ? h.student_ids.split(",")
            : [];
          for (const rawId of ids) {
            const sid = String(rawId).trim();
            if (sid) halaqahByStudent.set(sid, hName);
          }
        }
      }
      setHalaqahs(Array.from(new Set(halaqahNames)).sort());

      setLogs(
        allLogRows.map((l, idx) => {
          const sId = String(l.student_id || "").trim();
          const sNis = String(l.nis || "").trim();
          const meta = studentMeta.get(sId) || studentMeta.get(sNis);
          const hName =
            halaqahByStudent.get(sId) ||
            halaqahByStudent.get(sNis) ||
            `Halaqah ${l.muhafiz || "-"}`;
          return {
            log_id: String(l.log_id || `LOG-${idx}`),
            student_id: sId,
            student_name: String(l.student_name || "Santri"),
            nis: sNis,
            gender: String(l.gender || meta?.gender || "L").toUpperCase(),
            program: meta?.program || "Tahfidz",
            tanggal: String(l.tanggal || ""),
            sesi: String(l.sesi || "Pagi (Ba'da Subuh)"),
            tipe: String(l.tipe || "ZIYADAH").toUpperCase(),
            juz: Number(l.juz) || 30,
            surah: String(l.surah || `Juz ${l.juz || 30}`),
            halaman_list: String(l.halaman_list || ""),
            total_halaman: Number(l.total_halaman) || 1,
            nilai: String(l.nilai || "MUMTAZ").toUpperCase(),
            muhafiz: String(l.muhafiz || "-"),
            halaqah_name: hName,
            status_setoran: String(l.status_setoran || "LANJUT").toUpperCase(),
            catatan: String(l.catatan || ""),
          };
        })
      );
      setCurrentPage(1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadData(false);
    });
    return () => cancelAnimationFrame(id);
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);
    const d7 = new Date(now);
    d7.setDate(d7.getDate() - 6);
    const d7Str = d7.toISOString().slice(0, 10);
    const d30 = new Date(now);
    d30.setDate(d30.getDate() - 29);
    const d30Str = d30.toISOString().slice(0, 10);
    const monthPrefix = todayStr.slice(0, 7);
    const yearPrefix = todayStr.slice(0, 4);

    return logs.filter((l) => {
      const tgl = (l.tanggal || "").slice(0, 10);
      if (periodMode === "TODAY" && tgl !== todayStr) return false;
      if (periodMode === "YESTERDAY" && tgl !== yesterdayStr) return false;
      if (periodMode === "7D" && tgl < d7Str) return false;
      if (periodMode === "30D" && tgl < d30Str) return false;
      if (periodMode === "MONTH" && !tgl.startsWith(monthPrefix)) return false;
      if (periodMode === "YEAR" && !tgl.startsWith(yearPrefix)) return false;
      if (periodMode === "CUSTOM_DATE" && customDate && tgl !== customDate) {
        return false;
      }

      if (genderFilter === "L" && isPutriGender(l.gender)) return false;
      if (genderFilter === "P" && !isPutriGender(l.gender)) return false;

      if (tipeFilter === "ZIYADAH" && !isZiyadahTipe(l.tipe)) return false;
      if (tipeFilter === "MURAJAAH" && !isMurajaahTipe(l.tipe)) return false;
      if (tipeFilter === "MURAJAAH_SABQI" && !l.tipe.includes("SABQI")) {
        return false;
      }
      if (tipeFilter === "MURAJAAH_MANZIL" && !l.tipe.includes("MANZIL")) {
        return false;
      }
      if (tipeFilter === "TASMI" && !isTasmiTipe(l.tipe)) return false;

      if (nilaiFilter !== "ALL" && l.nilai !== nilaiFilter) return false;
      if (halaqahFilter !== "ALL" && l.halaqah_name !== halaqahFilter) {
        return false;
      }
      if (q) {
        return (
          l.student_name.toLowerCase().includes(q) ||
          l.nis.toLowerCase().includes(q) ||
          l.muhafiz.toLowerCase().includes(q) ||
          l.surah.toLowerCase().includes(q) ||
          l.halaqah_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    logs,
    search,
    periodMode,
    customDate,
    genderFilter,
    tipeFilter,
    nilaiFilter,
    halaqahFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const paginatedRows = useMemo(
    () => filtered.slice(pageStart, pageStart + PAGE_SIZE),
    [filtered, pageStart]
  );

  const summary = useMemo(() => {
    const totalEntri = filtered.length;
    const totalHalaman = filtered.reduce((acc, l) => acc + l.total_halaman, 0);
    const totalJuz = (totalHalaman / 20).toFixed(1);
    const mutqinCount = filtered.filter(
      (l) => l.nilai.includes("MUMTAZ") || l.nilai.includes("JAYYID_JIDDAN")
    ).length;
    const pctMutqin =
      totalEntri > 0 ? Math.round((mutqinCount / totalEntri) * 100) : 0;
    const zCount = filtered.filter((l) => isZiyadahTipe(l.tipe)).length;
    const mCount = filtered.filter((l) => isMurajaahTipe(l.tipe)).length;
    const tCount = filtered.filter((l) => isTasmiTipe(l.tipe)).length;

    return {
      totalEntri,
      totalHalaman,
      totalJuz,
      pctMutqin,
      zCount,
      mCount,
      tCount,
    };
  }, [filtered]);

  const detailStudentLogs = useMemo(() => {
    if (!detailLog) return [];
    return logs
      .filter(
        (l) =>
          (detailLog.student_id && l.student_id === detailLog.student_id) ||
          (detailLog.nis && l.nis === detailLog.nis)
      )
      .slice(0, 12);
  }, [detailLog, logs]);

  function resetAllFilters() {
    setSearch("");
    setPeriodMode("ALL");
    setCustomDate("");
    setGenderFilter("ALL");
    setTipeFilter("ALL");
    setNilaiFilter("ALL");
    setHalaqahFilter("ALL");
    setCurrentPage(1);
  }

  async function deleteLog(log: JournalLog) {
    const ok = await confirmAction({
      title: "Hapus Entri Setoran",
      message: `Hapus entri setoran "${log.student_name}" (${log.surah})?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("tahfidz_logs")
      .delete()
      .eq("log_id", log.log_id);

    if (error) {
      showToast(`Gagal menghapus entri: ${error.message}`, "error");
      return;
    }
    showToast(`Entri setoran "${log.student_name}" dihapus.`, "success");
    if (detailLog?.log_id === log.log_id) setDetailLog(null);
    await loadData(false);
  }

  function exportExcel() {
    if (filtered.length === 0) {
      showToast("Tidak ada data evaluasi untuk diekspor.", "warning");
      return;
    }
    const pLabel = getPeriodLabel(periodMode, customDate);
    const rowsHtml = filtered
      .map(
        (l, idx) => `<tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(formatDateIndoShort(l.tanggal))}</td>
          <td>${escapeHtml(l.sesi)}</td>
          <td>${escapeHtml(l.nis || "-")}</td>
          <td>${escapeHtml(l.student_name)}</td>
          <td>${isPutriGender(l.gender) ? "Putri" : "Putra"}</td>
          <td>${escapeHtml(l.program)}</td>
          <td>${escapeHtml(l.halaqah_name)}</td>
          <td>${escapeHtml(l.muhafiz)}</td>
          <td>${escapeHtml(formatTipeShort(l.tipe))}</td>
          <td>${l.juz}</td>
          <td>${escapeHtml(l.surah)}</td>
          <td>${escapeHtml(l.halaman_list || "-")}</td>
          <td>${l.total_halaman}</td>
          <td>${escapeHtml(l.nilai)}</td>
          <td>${escapeHtml(l.status_setoran)}</td>
          <td>${escapeHtml(l.catatan || "-")}</td>
        </tr>`
      )
      .join("");
    const html = `<html><head><meta charset="utf-8"/></head><body>
      <h3>LAPORAN EVALUASI & JURNAL SETORAN TAHFIDZ AL-QUR'AN</h3>
      <p>PPTQ Asnawiyyah Demak &bull; Periode: ${escapeHtml(pLabel)} &bull; Total: ${filtered.length} Entri</p>
      <table border="1">
        <thead><tr>
          <th>No</th><th>Tanggal</th><th>Sesi</th><th>NIS</th><th>Nama Santri</th><th>Gender</th>
          <th>Program</th><th>Halaqah</th><th>Muhafiz</th><th>Tipe</th>
          <th>Juz</th><th>Surah</th><th>Halaman</th><th>Total Hlm</th>
          <th>Nilai</th><th>Status</th><th>Catatan</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body></html>`;
    const blob = new Blob([html], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Laporan_Evaluasi_Tahfidz_${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengekspor ${filtered.length} entri ke Excel.`, "success");
  }

  function exportCsv() {
    if (filtered.length === 0) {
      showToast("Tidak ada data evaluasi untuk diekspor.", "warning");
      return;
    }
    const header =
      "Tanggal,Sesi,NIS,Santri,Gender,Halaqah,Muhafiz,Tipe,Juz,Surah,Halaman,Total_Halaman,Nilai,Status,Catatan\n";
    const body = filtered
      .map(
        (l) =>
          `"${l.tanggal}","${l.sesi}","${l.nis}","${l.student_name}","${
            isPutriGender(l.gender) ? "Putri" : "Putra"
          }","${l.halaqah_name}","${l.muhafiz}","${formatTipeShort(l.tipe)}",${
            l.juz
          },"${l.surah}","${l.halaman_list}",${l.total_halaman},"${l.nilai}","${
            l.status_setoran
          }","${l.catatan.replace(/"/g, '""')}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evaluasi-tahfidz-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengekspor ${filtered.length} entri ke CSV.`, "success");
  }

  function printReport() {
    if (filtered.length === 0) {
      showToast("Tidak ada data evaluasi untuk dicetak.", "warning");
      return;
    }
    const printRows = filtered.slice(0, 500);
    const pLabel = getPeriodLabel(periodMode, customDate);
    const now = new Date();
    const curDate = now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const curTime = now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const rowsHtml = printRows
      .map((item, idx) => {
        const tipeLabel = formatTipeShort(item.tipe);
        const badgeClass = isZiyadahTipe(item.tipe)
          ? "badge-green"
          : isTasmiTipe(item.tipe)
          ? "badge-purple"
          : "badge-yellow";
        const isUlang = item.status_setoran === "ULANG";
        const statusBadge = isUlang
          ? '<span class="badge badge-red">Ulang</span>'
          : '<span class="badge badge-green">Lanjut</span>';

        return `<tr>
          <td class="text-center font-bold">${idx + 1}</td>
          <td>
            <div class="font-bold">${escapeHtml(formatDateIndoShort(item.tanggal))}</div>
            <div class="text-sub">${escapeHtml(item.sesi || "-")}</div>
          </td>
          <td>
            <div class="font-bold">${escapeHtml(item.student_name)}</div>
            <div class="text-sub">NIS: ${escapeHtml(item.nis || "-")} &bull; ${
          isPutriGender(item.gender) ? "Putri" : "Putra"
        }</div>
          </td>
          <td>
            <div class="font-bold">${escapeHtml(item.halaqah_name)}</div>
            <div class="text-sub">${escapeHtml(item.muhafiz)}</div>
          </td>
          <td class="text-center"><span class="badge ${badgeClass}">${escapeHtml(tipeLabel)}</span></td>
          <td>
            <div class="font-bold">Juz ${item.juz} &bull; ${escapeHtml(item.surah)}</div>
            <div class="text-sub">${escapeHtml(item.halaman_list ? `Hlm ${item.halaman_list}` : "")} (${item.total_halaman} Hlm)</div>
          </td>
          <td class="text-center font-bold">${escapeHtml(item.nilai)}</td>
          <td class="text-center">${statusBadge}</td>
          <td class="text-small">${escapeHtml(item.catatan || "-")}</td>
        </tr>`;
      })
      .join("");

    const origin = window.location.origin;
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Laporan Evaluasi Tahfidz - PPTQ Asnawiyyah</title>
  <style>
    @page { size: A4 landscape; margin: 12mm 15mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #111827; background: #fff; line-height: 1.35; }
    .kop-container { display: flex; align-items: center; justify-content: center; gap: 16px; padding-bottom: 8px; border-bottom: 2.5px solid #065f46; }
    .kop-logo { width: 58px; height: 58px; object-fit: contain; }
    .kop-text { text-align: center; }
    .kop-text h1 { font-size: 15px; font-weight: 900; color: #065f46; text-transform: uppercase; }
    .kop-text h2 { font-size: 12px; font-weight: 700; color: #1f2937; margin-top: 1px; }
    .kop-text p { font-size: 9px; color: #4b5563; margin-top: 2px; }
    .sub-border { height: 1px; background: #065f46; margin-top: 2px; margin-bottom: 12px; }
    .report-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 10px; }
    .report-title h3 { font-size: 13px; font-weight: 800; color: #065f46; text-transform: uppercase; }
    .report-title p { font-size: 9.5px; color: #4b5563; margin-top: 1px; }
    .meta-box { text-align: right; font-size: 9px; color: #4b5563; line-height: 1.4; }
    .kpi-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .kpi-card { border: 1px solid #d1fae5; background: #f0fdf4; padding: 6px 10px; border-radius: 6px; }
    .kpi-card .k-title { font-size: 8px; font-weight: 700; color: #065f46; text-transform: uppercase; }
    .kpi-card .k-val { font-size: 14px; font-weight: 900; color: #065f46; margin-top: 2px; }
    .kpi-card .k-sub { font-size: 7.5px; color: #4b5563; }
    table { width: 100%; border-collapse: collapse; font-size: 9px; margin-bottom: 12px; }
    th { background-color: #065f46 !important; color: #fff !important; font-weight: 700; text-align: left; padding: 5px 6px; border: 1px solid #065f46; font-size: 8.5px; }
    td { padding: 4.5px 6px; border: 1px solid #e5e7eb; vertical-align: middle; }
    tr:nth-child(even) td { background-color: #f9fafb; }
    .text-center { text-align: center; }
    .text-sub { font-size: 7.5px; color: #6b7280; }
    .text-small { font-size: 8px; color: #374151; }
    .font-bold { font-weight: 700; }
    .badge { display: inline-block; padding: 1.5px 5px; border-radius: 3px; font-size: 7.5px; font-weight: 700; text-transform: uppercase; }
    .badge-green { background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0; }
    .badge-yellow { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .badge-purple { background: #f3e8ff; color: #6b21a8; border: 1px solid #e9d5ff; }
    .badge-red { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
    .footer-signatures { display: flex; justify-content: space-between; margin-top: 14px; page-break-inside: avoid; font-size: 9.5px; }
    .sig-box { text-align: center; width: 220px; }
    .sig-space { height: 42px; }
    .sig-name { font-weight: 800; border-bottom: 1px solid #111827; padding-bottom: 2px; display: inline-block; min-width: 170px; }
    .sig-role { font-size: 8.5px; color: #4b5563; margin-top: 2px; }
  </style>
</head>
<body>
  <div class="kop-container">
    <img src="${origin}/assets/img/logo-asnawiyyah.jpg" alt="Logo PPTQ Asnawiyyah" class="kop-logo" onerror="this.style.display='none'">
    <div class="kop-text">
      <h1>Pondok Pesantren Tahfidzul Qur'an Asnawiyyah</h1>
      <h2>Biro Pendidikan &amp; Pengasuhan Tahfidz Al-Qur'an</h2>
      <p>Pilangwetan RT 03 / RW 01, Kebonagung, Kabupaten Demak, Jawa Tengah 59583 &bull; Website: asnawiyyah.or.id</p>
    </div>
  </div>
  <div class="sub-border"></div>
  <div class="report-header">
    <div class="report-title">
      <h3>Laporan Evaluasi &amp; Jurnal Setoran Tahfidz</h3>
      <p>Periode Data: ${escapeHtml(pLabel)}</p>
    </div>
    <div class="meta-box">
      <div><strong>Waktu Cetak:</strong> ${escapeHtml(curDate)}, Pk ${escapeHtml(curTime)} WIB</div>
      <div><strong>Total Ditampilkan:</strong> ${printRows.length}${
      filtered.length > 500 ? ` dari ${filtered.length}` : ""
    } Transaksi</div>
    </div>
  </div>
  <div class="kpi-strip">
    <div class="kpi-card"><div class="k-title">Total Setoran</div><div class="k-val">${summary.totalEntri}</div><div class="k-sub">Entri Mutaba'ah</div></div>
    <div class="kpi-card"><div class="k-title">Volume Hafalan</div><div class="k-val">${summary.totalHalaman} Hlm</div><div class="k-sub">~ ${summary.totalJuz} Juz disetor</div></div>
    <div class="kpi-card"><div class="k-title">Kualitas Mutqin</div><div class="k-val">${summary.pctMutqin}%</div><div class="k-sub">Mumtaz &amp; Jayyid Jiddan</div></div>
    <div class="kpi-card"><div class="k-title">Rasio Ziyadah / Muroja'ah</div><div class="k-val">${summary.zCount} : ${summary.mCount}</div><div class="k-sub">Ziyadah vs Pengulangan</div></div>
  </div>
  <table>
    <thead><tr>
      <th class="text-center" style="width:25px;">No</th>
      <th style="width:85px;">Waktu &amp; Sesi</th>
      <th>Santri</th>
      <th>Halaqah &amp; Muhafiz</th>
      <th class="text-center" style="width:65px;">Tipe</th>
      <th>Materi Hafalan</th>
      <th class="text-center" style="width:60px;">Nilai</th>
      <th class="text-center" style="width:50px;">Status</th>
      <th>Catatan Muhafiz</th>
    </tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="footer-signatures">
    <div class="sig-box">
      <div>Mengetahui,</div>
      <div class="sig-role">Koordinator Tahfidz Al-Qur'an</div>
      <div class="sig-space"></div>
      <div class="sig-name">Koordinator Tahfidz</div>
      <div class="sig-role">Biro Pendidikan Tahfidz</div>
    </div>
    <div class="sig-box">
      <div>Demak, ${escapeHtml(curDate)}</div>
      <div class="sig-role">Pengasuh PPTQ Asnawiyyah</div>
      <div class="sig-space"></div>
      <div class="sig-name">Admin Utama / Pengasuh</div>
      <div class="sig-role">Pimpinan Pondok Pesantren</div>
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 1500);
      };
    } else {
      iframe.remove();
      window.print();
    }
  }

  return (
    <AdminShell title="Evaluasi & Riwayat Tahfidz">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header Bar */}
        <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                  EVALUASI &amp; JURNAL SETORAN
                </span>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Tahfidz Al-Qur&apos;an
                </span>
              </div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Evaluasi Tahfidz &amp; Riwayat Setoran{" "}
                <span className="text-xs font-semibold text-slate-400">
                  &bull; {todayLabel}
                </span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-xs dark:border-slate-700 dark:bg-slate-800">
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
              <span className="font-semibold text-slate-400">Periode:</span>
              <select
                value={periodMode}
                onChange={(e) => {
                  setPeriodMode(e.target.value as PeriodMode);
                  setCurrentPage(1);
                }}
                className="bg-transparent font-bold text-slate-800 outline-none dark:text-white"
              >
                <option value="ALL">Semua Data</option>
                <option value="TODAY">Hari Ini</option>
                <option value="YESTERDAY">Kemarin</option>
                <option value="7D">7 Hari Terakhir</option>
                <option value="30D">30 Hari Terakhir</option>
                <option value="MONTH">Bulan Ini</option>
                <option value="YEAR">Tahun Ini</option>
                <option value="CUSTOM_DATE">Tanggal Spesifik</option>
              </select>
            </div>

            {periodMode === "CUSTOM_DATE" && (
              <input
                type="date"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none dark:border-emerald-700 dark:bg-slate-800 dark:text-white"
              />
            )}

            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={printReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              aria-label="Refresh"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </section>

        {/* 4 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL SETORAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <BookOpen className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.totalEntri.toLocaleString("id-ID")}
              </span>
              <span className="text-xs font-bold text-white/90">Entri</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="truncate text-[10px] text-white/85">
                {getPeriodLabel(periodMode, customDate)}
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Jurnal
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                VOLUME HAFALAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.totalHalaman.toLocaleString("id-ID")}
              </span>
              <span className="text-xs font-bold text-white/90">Halaman</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                ~ {summary.totalJuz} Juz disetor
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Akumulasi
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                KUALITAS NILAI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Award className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : `${summary.pctMutqin}%`}
              </span>
              <span className="text-xs font-bold text-white/90">Mutqin</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Mumtaz &amp; Jayyid Jiddan
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-amber-700">
                Kelancaran
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                RASIO SETORAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <PieChart className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading
                  ? "..."
                  : `${summary.zCount.toLocaleString("id-ID")} Z : ${summary.mCount.toLocaleString("id-ID")} M`}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="truncate text-[10px] text-white/85">
                {summary.tCount > 0
                  ? `Ziyadah vs Muroja'ah (+${summary.tCount} Tasmi')`
                  : "Ziyadah vs Muroja'ah"}
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-sky-700">
                Seimbang
              </span>
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama santri, NIS, surah, atau muhafiz..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={genderFilter}
            onChange={(e) => {
              setGenderFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Gender</option>
            <option value="L">Putra (L)</option>
            <option value="P">Putri (P)</option>
          </select>

          <select
            value={tipeFilter}
            onChange={(e) => {
              setTipeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Tipe Setoran</option>
            <option value="ZIYADAH">Ziyadah</option>
            <option value="MURAJAAH">Semua Muroja&apos;ah</option>
            <option value="MURAJAAH_SABQI">Muroja&apos;ah Sabqi</option>
            <option value="MURAJAAH_MANZIL">Muroja&apos;ah Manzil</option>
            <option value="TASMI">Tasmi&apos;</option>
          </select>

          <select
            value={nilaiFilter}
            onChange={(e) => {
              setNilaiFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Nilai</option>
            <option value="MUMTAZ">Mumtaz</option>
            <option value="JAYYID_JIDDAN">Jayyid Jiddan</option>
            <option value="JAYYID">Jayyid</option>
            <option value="MAQBUL">Maqbul</option>
            <option value="DHAIF">Dhaif</option>
          </select>

          <select
            value={halaqahFilter}
            onChange={(e) => {
              setHalaqahFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Halaqah</option>
            {halaqahs.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>

          <span className="text-xs font-bold text-slate-500">
            {filtered.length.toLocaleString("id-ID")} Entri
          </span>

          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </section>

        {/* Journal Table (Desktop) + Mobile Card List */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-4 py-3 text-center">No</th>
                  <th className="px-3 py-3">Waktu &amp; Sesi</th>
                  <th className="px-3 py-3">Santri</th>
                  <th className="px-3 py-3">Halaqah &amp; Muhafiz</th>
                  <th className="px-3 py-3 text-center">Tipe</th>
                  <th className="px-3 py-3">Materi Hafalan</th>
                  <th className="px-3 py-3 text-center">Nilai</th>
                  <th className="px-3 py-3 text-center">Status</th>
                  <th className="px-3 py-3">Catatan</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat jurnal evaluasi setoran tahfidz dari Supabase...
                    </td>
                  </tr>
                ) : paginatedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Belum ada entri setoran yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((l, idx) => {
                    const isUlang = l.status_setoran === "ULANG";
                    const nilaiClass = l.nilai.includes("MUMTAZ")
                      ? "text-emerald-600 dark:text-emerald-400"
                      : l.nilai.includes("JAYYID_JIDDAN")
                      ? "text-teal-600 dark:text-teal-400"
                      : l.nilai.includes("DHAIF")
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-600 dark:text-slate-300";

                    return (
                      <tr
                        key={l.log_id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-4 py-3.5 text-center font-bold text-slate-400">
                          {pageStart + idx + 1}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <p className="font-bold text-slate-800 dark:text-slate-100">
                            {formatDateIndoShort(l.tanggal)}
                          </p>
                          <p className="text-[11px] text-slate-400">{l.sesi}</p>
                        </td>
                        <td className="px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => setDetailLog(l)}
                            className="text-left font-bold text-slate-900 transition hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                          >
                            {l.student_name}
                          </button>
                          <p className="text-[11px] text-slate-400">
                            NIS: {l.nis || "-"} &bull;{" "}
                            {isPutriGender(l.gender) ? "Putri" : "Putra"}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {l.halaqah_name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {l.muhafiz}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                              isZiyadahTipe(l.tipe)
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : isTasmiTipe(l.tipe)
                                ? "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                                : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {formatTipeShort(l.tipe)}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-bold text-slate-900 dark:text-white">
                            Juz {l.juz} &bull; {l.surah}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {l.halaman_list ? `Halaman ${l.halaman_list}` : ""}{" "}
                            ({l.total_halaman} Hlm)
                          </p>
                        </td>
                        <td
                          className={`px-3 py-3.5 text-center font-extrabold ${nilaiClass}`}
                        >
                          {l.nilai}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              isUlang
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            }`}
                          >
                            {isUlang ? "Ulang" : "Lanjut"}
                          </span>
                        </td>
                        <td
                          title={l.catatan || "-"}
                          className="max-w-[160px] truncate px-3 py-3.5 text-[11px] text-slate-500 dark:text-slate-400"
                        >
                          {l.catatan || "-"}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailLog(l)}
                              title="Lihat Detail & Riwayat Santri"
                              aria-label="Lihat Detail Santri"
                              className="rounded-lg bg-slate-100 p-1.5 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                              <User className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteLog(l)}
                              title="Hapus Entri"
                              aria-label="Hapus entri"
                              className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 p-4 dark:divide-slate-800 md:hidden">
            {loading ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Memuat jurnal setoran tahfidz...
              </p>
            ) : paginatedRows.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada entri setoran yang sesuai.
              </p>
            ) : (
              paginatedRows.map((l) => {
                const isUlang = l.status_setoran === "ULANG";
                return (
                  <div key={l.log_id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => setDetailLog(l)}
                          className="text-left text-xs font-bold text-slate-900 dark:text-white"
                        >
                          {l.student_name}
                        </button>
                        <p className="text-[10px] text-slate-400">
                          NIS: {l.nis || "-"} &bull;{" "}
                          {formatDateIndoShort(l.tanggal)}
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isZiyadahTipe(l.tipe)
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {formatTipeShort(l.tipe)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          Juz {l.juz} &bull; {l.surah}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {l.halaman_list ? `Hlm ${l.halaman_list}` : ""} (
                          {l.total_halaman} Hlm)
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] font-extrabold text-emerald-600">
                          {l.nilai}
                        </p>
                        <p
                          className={`text-[10px] font-bold ${
                            isUlang ? "text-rose-500" : "text-slate-400"
                          }`}
                        >
                          {isUlang ? "Ulang" : "Lanjut"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer */}
          {!loading && filtered.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">
                Menampilkan{" "}
                <span className="font-bold text-slate-800 dark:text-white">
                  {(pageStart + 1).toLocaleString("id-ID")}–
                  {Math.min(pageStart + PAGE_SIZE, filtered.length).toLocaleString("id-ID")}
                </span>{" "}
                dari{" "}
                <span className="font-bold text-slate-800 dark:text-white">
                  {filtered.length.toLocaleString("id-ID")}
                </span>{" "}
                entri
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="px-2 font-bold text-slate-600 dark:text-slate-300">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal Detail & Riwayat Santri */}
      {detailLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 p-5 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {detailLog.student_name}
                  </h3>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {detailLog.program}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  NIS: {detailLog.nis || "-"} &bull;{" "}
                  {isPutriGender(detailLog.gender) ? "Putri" : "Putra"} &bull;{" "}
                  {detailLog.halaqah_name} ({detailLog.muhafiz})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailLog(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <p className="text-[10px] font-extrabold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                  Detail Setoran Terpilih
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] text-slate-500">Tanggal</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {formatDateIndoShort(detailLog.tanggal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Tipe</p>
                    <p className="font-bold text-emerald-700 dark:text-emerald-300">
                      {formatTipeShort(detailLog.tipe)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Nilai</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {detailLog.nilai}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Status</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {detailLog.status_setoran}
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-slate-700 dark:text-slate-200">
                  <strong>Materi:</strong> Juz {detailLog.juz} &bull;{" "}
                  {detailLog.surah}{" "}
                  {detailLog.halaman_list ? `(Hlm ${detailLog.halaman_list})` : ""}{" "}
                  — {detailLog.total_halaman} Hlm
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  <strong>Catatan Muhafiz:</strong>{" "}
                  {detailLog.catatan || "Tidak ada catatan tambahan."}
                </p>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
                  Riwayat Terbaru Santri ({detailStudentLogs.length})
                </p>
                <div className="space-y-2">
                  {detailStudentLogs.map((row) => (
                    <div
                      key={row.log_id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-800 dark:text-slate-100">
                          Juz {row.juz} &bull; {row.surah}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {formatDateIndoShort(row.tanggal)} &bull;{" "}
                          {formatTipeShort(row.tipe)} &bull; {row.total_halaman}{" "}
                          Hlm
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="block font-extrabold text-emerald-600">
                          {row.nilai}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {row.status_setoran}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
              <Link
                href="/tahfidz"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                Buka Mutaba&apos;ah Tahfidz
              </Link>
              <button
                type="button"
                onClick={() => setDetailLog(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
