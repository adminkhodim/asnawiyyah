"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { fetchEmployeesFromGas } from "@/lib/api";
import { getSupabaseClient } from "@/lib/supabase";

type PeriodMode =
  | "TODAY"
  | "YESTERDAY"
  | "7D"
  | "30D"
  | "MONTH"
  | "YEAR"
  | "ALL"
  | "CUSTOM_DATE";

interface LogEntry {
  tanggal: string;
  muhafiz: string;
  student_name: string;
  tipe: string;
  juz: number;
  surah: string;
  nilai: string;
  total_halaman: number;
  sesi: string;
}

interface AsatidzActivity {
  id: string;
  nama: string;
  halaqahName: string;
  totalBinaan: number;
  setoranPeriod: number;
  halamanPeriod: number;
  setoranToday: number;
  setoranWeek: number;
  totalSetoran: number;
  lastActive: string;
  statusIzin: string;
  status: "AKTIF" | "IZIN" | "BELUM_SETOR";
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
      return customDate || "Tanggal Spesifik";
    default:
      return "Semua Waktu";
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getActiveSessionBanner(): { sesi: string; waktu: string } {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 10) {
    return { sesi: "Pagi (Ba'da Subuh)", waktu: "05:00 – 06:15 WIB" };
  }
  if (hour >= 14 && hour < 18) {
    return { sesi: "Sore (Ba'da Ashar)", waktu: "15:30 – 16:30 WIB" };
  }
  if (hour >= 18 && hour < 22) {
    return { sesi: "Malam (Ba'da Maghrib)", waktu: "18:00 – 19:30 WIB" };
  }
  return { sesi: "Di Luar Jam Sesi", waktu: "Persiapan Sesi Berikutnya" };
}

export default function KeaktifanAsatidzPage() {
  const { showToast } = useUiFeedback();
  const [rawLogs, setRawLogs] = useState<LogEntry[]>([]);
  const [baseProfiles, setBaseProfiles] = useState<
    { id: string; nama: string; halaqahName: string; totalBinaan: number }[]
  >([]);
  const [izinActiveNames, setIzinActiveNames] = useState<Set<string>>(
    new Set()
  );
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [periodMode, setPeriodMode] = useState<PeriodMode>("7D");
  const [customDate, setCustomDate] = useState("");
  const [detailTarget, setDetailTarget] = useState<AsatidzActivity | null>(
    null
  );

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

  const sessionBanner = useMemo(() => getActiveSessionBanner(), []);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const todayStr = new Date().toISOString().slice(0, 10);

      const [hlRes, izinRes, pegRes] = await Promise.all([
        supabase.from("tahfidz_halaqah").select("*"),
        supabase
          .from("izin_asatidz")
          .select("nama_asatidz, tanggal_mulai, tanggal_selesai, status")
          .eq("status", "DISETUJUI"),
        supabase.from("pegawai").select("employee_id, nama"),
      ]);

      const allLogs: LogEntry[] = [];
      let offset = 0;
      while (true) {
        const { data: chunk, error } = await supabase
          .from("tahfidz_logs")
          .select(
            "muhafiz, tanggal, student_name, tipe, juz, surah, nilai, total_halaman, sesi"
          )
          .order("tanggal", { ascending: false })
          .range(offset, offset + 999);
        if (error || !Array.isArray(chunk) || chunk.length === 0) break;
        for (const l of chunk) {
          allLogs.push({
            tanggal: String(l.tanggal || "").slice(0, 10),
            muhafiz: String(l.muhafiz || "").trim(),
            student_name: String(l.student_name || "Santri"),
            tipe: String(l.tipe || "ZIYADAH").toUpperCase(),
            juz: Number(l.juz) || 30,
            surah: String(l.surah || `Juz ${l.juz || 30}`),
            nilai: String(l.nilai || "MUMTAZ").toUpperCase(),
            total_halaman: Number(l.total_halaman) || 1,
            sesi: String(l.sesi || "-"),
          });
        }
        if (chunk.length < 1000) break;
        offset += 1000;
      }

      const halaqahs = Array.isArray(hlRes.data) ? hlRes.data : [];
      const izinList = Array.isArray(izinRes.data) ? izinRes.data : [];
      let pegawaiList = Array.isArray(pegRes.data) ? pegRes.data : [];
      if (pegawaiList.length === 0) {
        const gas = await fetchEmployeesFromGas().catch(() => []);
        pegawaiList = gas.map((g) => ({
          employee_id: g.employee_id,
          nama: g.nama,
        }));
      }

      const profileMap = new Map<
        string,
        { id: string; nama: string; halaqahName: string; totalBinaan: number }
      >();

      for (const h of halaqahs) {
        const nama = String(h.muhafiz || "").trim();
        if (!nama) continue;
        const key = nama.toLowerCase();
        const ids = Array.isArray(h.student_ids)
          ? h.student_ids
          : typeof h.student_ids === "string"
          ? h.student_ids.split(",").filter(Boolean)
          : [];
        const existing = profileMap.get(key);
        if (existing) {
          existing.totalBinaan += ids.length;
        } else {
          profileMap.set(key, {
            id: String(h.halaqah_id || key),
            nama,
            halaqahName: String(h.nama_halaqah || `Halaqah ${nama}`),
            totalBinaan: ids.length,
          });
        }
      }

      for (const p of pegawaiList) {
        const nama = String(p.nama || "").trim();
        if (!nama) continue;
        const key = nama.toLowerCase();
        if (!profileMap.has(key)) {
          profileMap.set(key, {
            id: String(p.employee_id || key),
            nama,
            halaqahName: "Pengajar / Staf",
            totalBinaan: 0,
          });
        }
      }

      const izinSet = new Set<string>();
      for (const iz of izinList) {
        const nama = String(iz.nama_asatidz || "").trim().toLowerCase();
        const start = String(iz.tanggal_mulai || "").slice(0, 10);
        const end = String(iz.tanggal_selesai || start).slice(0, 10);
        if (nama && todayStr >= start && todayStr <= end) {
          izinSet.add(nama);
        }
      }

      setRawLogs(allLogs);
      setBaseProfiles(Array.from(profileMap.values()));
      setIzinActiveNames(izinSet);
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

  const rows = useMemo<AsatidzActivity[]>(() => {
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

    const inPeriod = (tgl: string): boolean => {
      if (!tgl) return false;
      switch (periodMode) {
        case "TODAY":
          return tgl === todayStr;
        case "YESTERDAY":
          return tgl === yesterdayStr;
        case "7D":
          return tgl >= d7Str;
        case "30D":
          return tgl >= d30Str;
        case "MONTH":
          return tgl.startsWith(monthPrefix);
        case "YEAR":
          return tgl.startsWith(yearPrefix);
        case "CUSTOM_DATE":
          return customDate ? tgl === customDate : true;
        default:
          return true;
      }
    };

    const map = new Map<string, AsatidzActivity>();
    for (const p of baseProfiles) {
      map.set(p.nama.toLowerCase(), {
        ...p,
        setoranPeriod: 0,
        halamanPeriod: 0,
        setoranToday: 0,
        setoranWeek: 0,
        totalSetoran: 0,
        lastActive: "-",
        statusIzin: izinActiveNames.has(p.nama.toLowerCase())
          ? "Sedang Izin"
          : "",
        status: "BELUM_SETOR",
      });
    }

    for (const l of rawLogs) {
      if (!l.muhafiz) continue;
      const key = l.muhafiz.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          id: key,
          nama: l.muhafiz,
          halaqahName: `Halaqah ${l.muhafiz}`,
          totalBinaan: 0,
          setoranPeriod: 0,
          halamanPeriod: 0,
          setoranToday: 0,
          setoranWeek: 0,
          totalSetoran: 0,
          lastActive: "-",
          statusIzin: izinActiveNames.has(key) ? "Sedang Izin" : "",
          status: "BELUM_SETOR",
        };
        map.set(key, entry);
      }

      entry.totalSetoran += 1;
      if (l.tanggal === todayStr) entry.setoranToday += 1;
      if (l.tanggal && l.tanggal >= d7Str) entry.setoranWeek += 1;
      if (inPeriod(l.tanggal)) {
        entry.setoranPeriod += 1;
        entry.halamanPeriod += l.total_halaman;
      }
      if (
        l.tanggal &&
        (entry.lastActive === "-" || l.tanggal > entry.lastActive)
      ) {
        entry.lastActive = l.tanggal;
      }
    }

    return Array.from(map.values())
      .map((r) => {
        const isIzin = izinActiveNames.has(r.nama.toLowerCase());
        const status: AsatidzActivity["status"] = isIzin
          ? "IZIN"
          : r.setoranPeriod > 0
          ? "AKTIF"
          : "BELUM_SETOR";
        return { ...r, status };
      })
      .sort(
        (a, b) =>
          b.setoranPeriod - a.setoranPeriod || a.nama.localeCompare(b.nama)
      );
  }, [baseProfiles, rawLogs, izinActiveNames, periodMode, customDate]);

  const summary = useMemo(() => {
    const total = rows.length;
    const aktif = rows.filter((r) => r.status === "AKTIF").length;
    const izin = rows.filter((r) => r.status === "IZIN").length;
    const setoranPeriode = rows.reduce((acc, r) => acc + r.setoranPeriod, 0);
    return { total, aktif, izin, setoranPeriode };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (q) {
        return (
          r.nama.toLowerCase().includes(q) ||
          r.halaqahName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, search, statusFilter]);

  const detailLogs = useMemo(() => {
    if (!detailTarget) return [];
    const targetKey = detailTarget.nama.toLowerCase();
    return rawLogs
      .filter((l) => l.muhafiz.toLowerCase() === targetKey)
      .slice(0, 15);
  }, [detailTarget, rawLogs]);

  function exportExcel() {
    if (filtered.length === 0) {
      showToast("Tidak ada data keaktifan untuk diekspor.", "warning");
      return;
    }
    const pLabel = getPeriodLabel(periodMode, customDate);
    const rowsHtml = filtered
      .map(
        (r, i) =>
          `<tr><td>${i + 1}</td><td>${escapeHtml(r.nama)}</td><td>${escapeHtml(
            r.halaqahName
          )}</td><td>${r.totalBinaan}</td><td>${r.setoranPeriod}</td><td>${
            r.halamanPeriod
          }</td><td>${r.setoranToday}</td><td>${r.totalSetoran}</td><td>${
            r.lastActive
          }</td><td>${r.status}</td></tr>`
      )
      .join("");
    const html = `<html><head><meta charset="utf-8"/></head><body><h3>Laporan Keaktifan Asatidz - ${escapeHtml(
      pLabel
    )}</h3><table border="1"><thead><tr><th>No</th><th>Asatidz</th><th>Halaqah</th><th>Binaan</th><th>Setoran Periode</th><th>Halaman</th><th>Hari Ini</th><th>Total Log</th><th>Terakhir Aktif</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
    const blob = new Blob([html], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keaktifan-asatidz-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Laporan Keaktifan Asatidz berhasil diekspor (.xls).", "success");
  }

  function exportCsv() {
    if (filtered.length === 0) {
      showToast("Tidak ada data keaktifan untuk diekspor.", "warning");
      return;
    }
    const header =
      "Asatidz,Halaqah,Binaan,Setoran_Periode,Halaman_Periode,Hari_Ini,Total_Log,Terakhir_Aktif,Status\n";
    const body = filtered
      .map(
        (r) =>
          `"${r.nama}","${r.halaqahName}",${r.totalBinaan},${r.setoranPeriod},${r.halamanPeriod},${r.setoranToday},${r.totalSetoran},"${r.lastActive}","${r.status}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keaktifan-asatidz-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Laporan Keaktifan Asatidz berhasil diekspor (.csv).", "success");
  }

  function printReport() {
    if (filtered.length === 0) {
      showToast("Tidak ada data keaktifan untuk dicetak.", "warning");
      return;
    }
    const pLabel = getPeriodLabel(periodMode, customDate);
    const origin = window.location.origin;
    const rowsHtml = filtered
      .map(
        (r, i) =>
          `<tr><td style="text-align:center;">${i + 1}</td><td><strong>${escapeHtml(
            r.nama
          )}</strong><br/><span style="color:#6b7280;font-size:8px;">${escapeHtml(
            r.halaqahName
          )}</span></td><td style="text-align:center;">${
            r.totalBinaan
          }</td><td style="text-align:center;font-weight:700;">${
            r.setoranPeriod
          }</td><td style="text-align:center;">${
            r.halamanPeriod
          } Hlm</td><td style="text-align:center;">${
            r.totalSetoran
          }</td><td style="text-align:center;">${escapeHtml(
            r.lastActive
          )}</td><td style="text-align:center;font-weight:700;">${r.status}</td></tr>`
      )
      .join("");
    const html = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Laporan Keaktifan Asatidz</title>
    <style>@page{size:A4 landscape;margin:12mm 15mm;}body{font-family:'Segoe UI',Arial,sans-serif;color:#111827;font-size:10px;}
    .kop{display:flex;align-items:center;justify-content:center;gap:14px;border-bottom:2.5px solid #065f46;padding-bottom:8px;margin-bottom:12px;}
    .kop img{width:54px;height:54px;object-fit:contain;}.kop h1{font-size:15px;color:#065f46;margin:0;text-transform:uppercase;}.kop p{margin:2px 0 0;font-size:9px;color:#4b5563;}
    table{width:100%;border-collapse:collapse;}th{background:#065f46;color:#fff;padding:6px;border:1px solid #065f46;}td{padding:5px 6px;border:1px solid #e5e7eb;}tr:nth-child(even) td{background:#f9fafb;}</style></head>
    <body><div class="kop"><img src="${origin}/assets/img/logo-asnawiyyah.jpg" onerror="this.style.display='none'"/><div><h1>PPTQ Asnawiyyah Demak</h1><p>Laporan Keaktifan Asatidz &amp; Muhafiz &bull; Periode: ${escapeHtml(
      pLabel
    )}</p></div></div>
    <table><thead><tr><th>No</th><th>Asatidz &amp; Halaqah</th><th>Binaan</th><th>Setoran Periode</th><th>Volume</th><th>Total Log</th><th>Terakhir Aktif</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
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
    <AdminShell title="Keaktifan Asatidz">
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
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                KEPEGAWAIAN &amp; ASATIDZ
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Keaktifan Asatidz &amp; Muhafiz{" "}
                <span className="text-xs font-semibold text-slate-400">
                  &bull; {todayLabel}
                </span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-xs dark:border-slate-700 dark:bg-slate-800">
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
              <select
                value={periodMode}
                onChange={(e) => setPeriodMode(e.target.value as PeriodMode)}
                className="bg-transparent font-bold text-slate-800 outline-none dark:text-white"
              >
                <option value="TODAY">Hari Ini</option>
                <option value="YESTERDAY">Kemarin</option>
                <option value="7D">7 Hari Terakhir</option>
                <option value="30D">30 Hari Terakhir</option>
                <option value="MONTH">Bulan Ini</option>
                <option value="YEAR">Tahun Ini</option>
                <option value="ALL">Semua Waktu</option>
                <option value="CUSTOM_DATE">Tanggal Spesifik</option>
              </select>
            </div>
            {periodMode === "CUSTOM_DATE" && (
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="rounded-xl border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-emerald-700 dark:bg-slate-800"
              />
            )}
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={printReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              aria-label="Refresh"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </section>

        {/* Active Session Timeline Banner */}
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            <span className="font-bold text-emerald-800 dark:text-emerald-300">
              Sesi Saat Ini: {sessionBanner.sesi}
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              ({sessionBanner.waktu})
            </span>
          </div>
          <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700 shadow-2xs dark:bg-slate-900 dark:text-emerald-300">
            Periode: {getPeriodLabel(periodMode, customDate)}
          </span>
        </section>

        {/* 4 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL ASATIDZ
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.total}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Terdata aktif</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                AKTIF PERIODE INI
              </span>
              <CheckCircle2 className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.aktif}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Ada log setoran</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                SETORAN DISIMAK
              </span>
              <ClipboardCheck className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.setoranPeriode.toLocaleString("id-ID")}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              {getPeriodLabel(periodMode, customDate)}
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                SEDANG IZIN
              </span>
              <UserCheck className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.izin}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Izin disetujui hari ini
            </p>
          </div>
        </section>

        {/* Search & Filter */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama asatidz atau halaqah..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "AKTIF", label: "Aktif" },
                { id: "IZIN", label: "Izin" },
                { id: "BELUM_SETOR", label: "Belum Setor" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`rounded-xl px-3.5 py-1.5 font-bold transition ${
                  statusFilter === pill.id
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </section>

        {/* Data Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Asatidz / Muhafiz</th>
                  <th className="px-3 py-3">Binaan</th>
                  <th className="px-3 py-3">Hari Ini</th>
                  <th className="px-3 py-3">Periode Terpilih</th>
                  <th className="px-3 py-3">Total Log</th>
                  <th className="px-3 py-3">Terakhir Aktif</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat rekap keaktifan asatidz...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Tidak ada data asatidz yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr
                      key={r.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setDetailTarget(r)}
                          className="text-left font-bold text-slate-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                        >
                          {r.nama}
                        </button>
                        <p className="text-[11px] text-slate-400">
                          {r.halaqahName}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                        {r.totalBinaan} Santri
                      </td>
                      <td className="px-3 py-3.5 font-extrabold text-sky-600">
                        {r.setoranToday} Setoran
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-extrabold text-emerald-600">
                          {r.setoranPeriod} Setoran
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {r.halamanPeriod} Halaman
                        </p>
                      </td>
                      <td className="px-3 py-3.5 font-bold text-slate-600 dark:text-slate-300">
                        {r.totalSetoran}
                      </td>
                      <td className="px-3 py-3.5 text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {r.lastActive}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            r.status === "AKTIF"
                              ? "bg-emerald-50 text-emerald-700"
                              : r.status === "IZIN"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {r.status === "AKTIF"
                            ? "Aktif"
                            : r.status === "IZIN"
                            ? "Izin"
                            : "Belum Setor"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailTarget(r)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Detail Aktivitas Asatidz */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 p-5 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {detailTarget.nama}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailTarget.halaqahName} &bull; {detailTarget.totalBinaan}{" "}
                  Santri Binaan &bull; {detailTarget.totalSetoran} Total Log
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-xs">
              <p className="mb-3 text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
                15 Riwayat Setoran Terbaru yang Disimak
              </p>
              {detailLogs.length === 0 ? (
                <p className="py-8 text-center text-slate-400">
                  Belum ada riwayat setoran yang tercatat.
                </p>
              ) : (
                <div className="space-y-2">
                  {detailLogs.map((log, i) => (
                    <div
                      key={`${log.tanggal}-${i}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-800 dark:text-slate-100">
                          {log.student_name} — Juz {log.juz} ({log.surah})
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {log.tanggal} &bull; {log.sesi} &bull; {log.tipe} (
                          {log.total_halaman} Hlm)
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        {log.nilai}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 px-5 py-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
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
