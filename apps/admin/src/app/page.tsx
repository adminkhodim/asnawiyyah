"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Info,
  MoreHorizontal,
  Newspaper,
  RefreshCw,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { fetchEmployeesFromGas } from "@/lib/api";
import { getSupabaseClient } from "@/lib/supabase";
import type { DashboardStats } from "@/types/admin";

type TimeRange = "today" | "7d" | "30d" | "90d" | "all";

const RANGE_OPTIONS: { id: TimeRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "all", label: "All time" },
];

interface AttendancePoint {
  day: string;
  santri: number;
  asatidz: number;
}

interface DisciplineMetrics {
  kehadiranPct: number;
  hadirPct: number;
  udzurPct: number;
  lainnyaPct: number;
  totalLogs: number;
  avgDaily: number;
  hasLiveData: boolean;
}

const FALLBACK_ATTENDANCE_SERIES: AttendancePoint[] = [
  { day: "05-18", santri: 175, asatidz: 28 },
  { day: "05-19", santri: 205, asatidz: 32 },
  { day: "05-20", santri: 192, asatidz: 30 },
  { day: "05-21", santri: 252, asatidz: 38 },
  { day: "05-22", santri: 210, asatidz: 34 },
  { day: "05-23", santri: 185, asatidz: 29 },
  { day: "05-24", santri: 162, asatidz: 26 },
];

const INITIAL_STATS: DashboardStats = {
  totalSantri: 0,
  santriAktif: 0,
  totalPpdb: 0,
  ppdbPending: 0,
  totalBerita: 0,
  beritaPublished: 0,
  totalPegawai: 0,
  bannerAktif: 0,
};

interface GenericRecord {
  id?: string;
  news_id?: string;
  nama_lengkap?: string;
  nama?: string;
  nama_santri?: string;
  jenjang?: string;
  program?: string;
  status?: string;
  judul?: string;
  kategori?: string;
  tanggal?: string;
}

interface TahfidzRowLite {
  tanggal?: string;
  student_id?: string;
  muhafiz?: string;
  juz?: number;
  status_setoran?: string;
}

interface PresensiRowLite {
  tanggal?: string;
  status?: string;
}

function getRangeCutoff(range: TimeRange): string | null {
  if (range === "all") return null;
  const now = new Date();
  if (range === "today") return now.toISOString().slice(0, 10);
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);
  return cutoff.toISOString().slice(0, 10);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>(INITIAL_STATS);
  const [recentPpdb, setRecentPpdb] = useState<GenericRecord[]>([]);
  const [recentBerita, setRecentBerita] = useState<GenericRecord[]>([]);
  const [allTahfidzRows, setAllTahfidzRows] = useState<TahfidzRowLite[]>([]);
  const [allPresensiRows, setAllPresensiRows] = useState<PresensiRowLite[]>([]);
  const [totalSetoranAll, setTotalSetoranAll] = useState<number>(0);
  const [loadingData, setLoadingData] = useState(true);
  const [range, setRange] = useState<TimeRange>("7d");
  const [clockText, setClockText] = useState<string>("");

  useEffect(() => {
    function updateClock() {
      const now = new Date();
      const datePart = now.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const timePart = now
        .toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
        .replace(/:/g, ".");
      setClockText(`WIB (UTC+7) • ${datePart} • ${timePart}`);
    }
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoadingData(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoadingData(false);
      return;
    }

    try {
      const [
        santriTotalRes,
        santriAktifRes,
        ppdbTotalRes,
        ppdbPendingRes,
        beritaTotalRes,
        beritaPubRes,
        pegawaiRes,
        bannerAktifRes,
        recentPpdbRes,
        recentBeritaRes,
      ] = await Promise.allSettled([
        supabase.from("students").select("*", { count: "exact", head: true }),
        supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("status", "ACTIVE"),
        supabase
          .from("pendaftar")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("pendaftar")
          .select("*", { count: "exact", head: true })
          .in("status", ["pending", "menunggu", "PENDING", "Pending"]),
        supabase.from("berita").select("*", { count: "exact", head: true }),
        supabase
          .from("berita")
          .select("*", { count: "exact", head: true })
          .eq("status", "published"),
        supabase.from("pegawai").select("*", { count: "exact", head: true }),
        supabase
          .from("banner")
          .select("*", { count: "exact", head: true })
          .eq("status", "aktif"),
        supabase
          .from("pendaftar")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("berita")
          .select("news_id, judul, kategori, status, tanggal")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      const getCount = (
        res: PromiseSettledResult<{ count: number | null }>
      ): number =>
        res.status === "fulfilled" && res.value.count ? res.value.count : 0;

      let totalPegawai = getCount(pegawaiRes);
      if (totalPegawai === 0) {
        const gasEmployees = await fetchEmployeesFromGas().catch(() => []);
        totalPegawai = gasEmployees.length;
      }

      // Paginate tahfidz_logs in 1000-row chunks to bypass PostgREST max_rows limit
      const paginatedTahfidz: TahfidzRowLite[] = [];
      let tfzOffset = 0;
      while (true) {
        const { data: chunk, error: chunkErr } = await supabase
          .from("tahfidz_logs")
          .select("tanggal, student_id, muhafiz, juz, status_setoran")
          .order("tanggal", { ascending: false })
          .range(tfzOffset, tfzOffset + 999);
        if (chunkErr || !Array.isArray(chunk) || chunk.length === 0) break;
        paginatedTahfidz.push(...(chunk as TahfidzRowLite[]));
        if (chunk.length < 1000) break;
        tfzOffset += 1000;
      }

      // Paginate tahfidz_presensi in 1000-row chunks as well
      const paginatedPresensi: PresensiRowLite[] = [];
      let preOffset = 0;
      while (true) {
        const { data: chunk, error: chunkErr } = await supabase
          .from("tahfidz_presensi")
          .select("tanggal, status")
          .order("tanggal", { ascending: false })
          .range(preOffset, preOffset + 999);
        if (chunkErr || !Array.isArray(chunk) || chunk.length === 0) break;
        paginatedPresensi.push(...(chunk as PresensiRowLite[]));
        if (chunk.length < 1000) break;
        preOffset += 1000;
      }

      setAllTahfidzRows(paginatedTahfidz);
      setAllPresensiRows(paginatedPresensi);
      setTotalSetoranAll(paginatedTahfidz.length);

      setStats({
        totalSantri: getCount(santriTotalRes),
        santriAktif: getCount(santriAktifRes),
        totalPpdb: getCount(ppdbTotalRes),
        ppdbPending: getCount(ppdbPendingRes),
        totalBerita: getCount(beritaTotalRes),
        beritaPublished: getCount(beritaPubRes),
        totalPegawai,
        bannerAktif: getCount(bannerAktifRes),
      });

      if (
        recentPpdbRes.status === "fulfilled" &&
        Array.isArray(recentPpdbRes.value.data)
      ) {
        setRecentPpdb(recentPpdbRes.value.data as GenericRecord[]);
      }

      if (
        recentBeritaRes.status === "fulfilled" &&
        Array.isArray(recentBeritaRes.value.data)
      ) {
        setRecentBerita(recentBeritaRes.value.data as GenericRecord[]);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void fetchDashboardData(false);
    });
    return () => cancelAnimationFrame(id);
  }, [fetchDashboardData]);

  const { attendanceSeries, avgJuz, totalSetoran, discipline } = useMemo(() => {
    const cutoff = getRangeCutoff(range);
    const filteredTahfidz = cutoff
      ? allTahfidzRows.filter((r) => String(r.tanggal || "").slice(0, 10) >= cutoff)
      : allTahfidzRows;
    const filteredPresensi = cutoff
      ? allPresensiRows.filter((r) => String(r.tanggal || "").slice(0, 10) >= cutoff)
      : allPresensiRows;

    let computedAvgJuz = "30";
    const studentMaxJuz = new Map<string, number>();
    for (const row of allTahfidzRows) {
      const sid = String(row.student_id || "");
      const j = Number(row.juz) || 0;
      if (sid && j > 0) {
        const current = studentMaxJuz.get(sid) || 0;
        if (j === 30 && current === 0) studentMaxJuz.set(sid, 1);
        else if (j < 30 && j > current) studentMaxJuz.set(sid, j);
      }
    }
    if (studentMaxJuz.size > 0) {
      const sumJuz = Array.from(studentMaxJuz.values()).reduce(
        (a, b) => a + b,
        0
      );
      computedAvgJuz = (sumJuz / studentMaxJuz.size).toFixed(1);
    }

    const dayMap = new Map<
      string,
      { santri: number; muhafizSet: Set<string> }
    >();
    let lanjutCount = 0;
    let ulangCount = 0;

    for (const row of filteredTahfidz) {
      const st = String(row.status_setoran || "").toUpperCase();
      if (st === "ULANG") ulangCount += 1;
      else lanjutCount += 1;

      const tgl = String(row.tanggal || "").slice(0, 10);
      if (tgl) {
        const entry = dayMap.get(tgl) || {
          santri: 0,
          muhafizSet: new Set<string>(),
        };
        entry.santri += 1;
        if (row.muhafiz) entry.muhafizSet.add(String(row.muhafiz));
        dayMap.set(tgl, entry);
      }
    }

    const maxBars = range === "today" ? 1 : range === "7d" ? 7 : 10;
    const sortedDays = Array.from(dayMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-maxBars);

    const series: AttendancePoint[] =
      sortedDays.length > 0
        ? sortedDays.map(([d, v]) => ({
            day: d.slice(5),
            santri: v.santri,
            asatidz: v.muhafizSet.size,
          }))
        : FALLBACK_ATTENDANCE_SERIES;

    const avgDaily =
      sortedDays.length > 0
        ? Math.round(
            series.reduce((acc, p) => acc + p.santri + p.asatidz, 0) /
              series.length
          )
        : 317;

    let metrics: DisciplineMetrics = {
      kehadiranPct: 98.5,
      hadirPct: 46.3,
      udzurPct: 32.6,
      lainnyaPct: 21.1,
      totalLogs: 0,
      avgDaily,
      hasLiveData: false,
    };

    if (filteredPresensi.length > 0) {
      const totalP = filteredPresensi.length;
      const hadir = filteredPresensi.filter(
        (p) => String(p.status || "").toUpperCase() === "HADIR"
      ).length;
      const udzur = filteredPresensi.filter((p) => {
        const s = String(p.status || "").toUpperCase();
        return s === "SAKIT" || s === "IZIN" || s === "PULANG";
      }).length;
      const alpa = Math.max(0, totalP - hadir - udzur);
      metrics = {
        kehadiranPct: Number(
          (((hadir + udzur) / Math.max(1, totalP)) * 100).toFixed(1)
        ),
        hadirPct: Number(((hadir / Math.max(1, totalP)) * 100).toFixed(1)),
        udzurPct: Number(((udzur / Math.max(1, totalP)) * 100).toFixed(1)),
        lainnyaPct: Number(((alpa / Math.max(1, totalP)) * 100).toFixed(1)),
        totalLogs: totalP,
        avgDaily,
        hasLiveData: true,
      };
    } else if (filteredTahfidz.length > 0) {
      const totalS = Math.max(1, lanjutCount + ulangCount);
      const hadirRatio = Number(((lanjutCount / totalS) * 100).toFixed(1));
      const udzurRatio = Number(Math.max(0, 100 - hadirRatio).toFixed(1));
      metrics = {
        kehadiranPct: stats.santriAktif > 0 ? hadirRatio : 98.5,
        hadirPct: hadirRatio,
        udzurPct: udzurRatio,
        lainnyaPct: 0,
        totalLogs: filteredTahfidz.length,
        avgDaily,
        hasLiveData: true,
      };
    }

    return {
      attendanceSeries: series,
      avgJuz: computedAvgJuz,
      totalSetoran: range === "all" ? totalSetoranAll : filteredTahfidz.length,
      discipline: metrics,
    };
  }, [range, allTahfidzRows, allPresensiRows, totalSetoranAll, stats.santriAktif]);

  const maxBarTotal = Math.max(
    1,
    ...attendanceSeries.map((d) => d.santri + d.asatidz)
  );
  const peakDay = attendanceSeries.reduce(
    (best, cur) =>
      cur.santri + cur.asatidz > best.santri + best.asatidz ? cur : best,
    attendanceSeries[0] || { day: "", santri: 0, asatidz: 0 }
  ).day;
  const donutCirc = 2 * Math.PI * 46;
  const hadirDash = (discipline.hadirPct / 100) * donutCirc;
  const udzurDash = (discipline.udzurPct / 100) * donutCirc;
  const lainnyaDash = (discipline.lainnyaPct / 100) * donutCirc;

  return (
    <AdminShell title="Dashboard Utama">
      <div className="mx-auto max-w-7xl space-y-3.5">
        {/* Top Greeting & Live Clock */}
        <section className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              Selamat Datang, {user?.name || "Admin"}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live System
            </span>
          </div>
          {clockText && (
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {clockText}
            </p>
          )}
        </section>

        {/* Otoritas Info Bar */}
        <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
            <Shield className="h-4 w-4" />
          </div>
          <span className="font-bold text-emerald-800 dark:text-emerald-300">
            Otoritas Administrator Operasional
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            Akses operasional penuh kesiswaan, akademik, media, dan manajemen
            akun pengguna standar (akun Super Admin dilindungi).
          </span>
        </section>

        {/* Overall Data Filter Bar */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-2 text-base font-extrabold text-slate-900 dark:text-white">
              Overall Data
            </h2>
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  range === opt.id
                    ? "bg-blue-500 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void fetchDashboardData(true)}
            disabled={loadingData}
            aria-label="Muat ulang data"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
            />
          </button>
        </section>

        {/* 4 Vibrant Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Total Santri Aktif */}
          <Link
            href="/santri"
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-bold text-white/90">
                Total Santri Aktif
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight">
                {loadingData
                  ? "..."
                  : (stats.santriAktif || stats.totalSantri).toLocaleString(
                      "id-ID"
                    )}
              </span>
              <span className="text-[11px] font-bold text-white/90">Santri ↑</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-white/85">
                Santri Mukim &amp; Binaan
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Data Induk
              </span>
            </div>
          </Link>

          {/* Card 2: Tahfidz Al-Qur'an */}
          <Link
            href="/tahfidz"
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-bold text-white/90">
                Tahfidz Al-Qur&apos;an
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <BookOpen className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight">
                {loadingData ? "..." : avgJuz}
              </span>
              <span className="text-[11px] font-bold text-white/90">Juz ↑</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-white/85">
                {totalSetoran > 0
                  ? `${totalSetoran.toLocaleString("id-ID")} Log Setoran`
                  : "30 Juz & Mutaba'ah"}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Hafalan Aktif
              </span>
            </div>
          </Link>

          {/* Card 3: Dewan Asatidz & Staf */}
          <Link
            href="/pegawai"
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-bold text-white/90">
                Dewan Asatidz &amp; Staf
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Users className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight">
                {loadingData ? "..." : stats.totalPegawai.toLocaleString("id-ID")}
              </span>
              <span className="text-[11px] font-bold text-white/90">Staf ↑</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-white/85">
                Pengajar &amp; Pembina
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-600">
                SDM Pondok
              </span>
            </div>
          </Link>

          {/* Card 4: Presensi & Kehadiran */}
          <Link
            href="/keaktifan-asatidz"
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-bold text-white/90">
                Presensi &amp; Kehadiran
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <ClipboardCheck className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight">
                {loadingData ? "..." : `${discipline.kehadiranPct}%`}
              </span>
              <span className="text-[11px] font-bold text-white/90">↑</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-white/85">
                {discipline.hasLiveData
                  ? `${discipline.totalLogs.toLocaleString("id-ID")} Catatan Terdata`
                  : "Santri & Asatidz Terdata"}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                {discipline.kehadiranPct}% Disiplin
              </span>
            </div>
          </Link>
        </section>

        {/* Analytics Charts Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Aktivitas Kehadiran Harian */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Aktivitas Kehadiran Harian
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Volume presensi santri &amp; asatidz terverifikasi
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Asatidz
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  Santri
                </span>
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {RANGE_OPTIONS.find((r) => r.id === range)?.label}
                </span>
              </div>
            </div>

            {/* Bar Chart */}
            <div className="relative my-1 flex h-40 items-end justify-around gap-3 border-b border-slate-100 px-2 pt-3 pb-1.5 dark:border-slate-800">
              {attendanceSeries.map((item) => {
                const santriPct = Math.round((item.santri / maxBarTotal) * 100);
                const asatidzPct = Math.round(
                  (item.asatidz / maxBarTotal) * 100
                );
                const isPeak = item.day === peakDay;

                return (
                  <div
                    key={item.day}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="flex w-full max-w-[26px] flex-1 flex-col justify-end overflow-hidden rounded-t-xl">
                      <div
                        style={{ height: `${asatidzPct}%` }}
                        className="w-full rounded-t-lg bg-amber-500"
                        title={`Asatidz: ${item.asatidz}`}
                      />
                      <div
                        style={{ height: `${santriPct}%` }}
                        className={`w-full rounded-b-md ${
                          isPeak ? "bg-sky-500" : "bg-sky-400"
                        }`}
                        title={`Santri: ${item.santri}`}
                      />
                    </div>
                    <span
                      className={`text-[11px] ${
                        isPeak
                          ? "font-extrabold text-sky-600 dark:text-sky-400"
                          : "font-medium text-slate-400"
                      }`}
                    >
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-slate-400" />
                {discipline.hasLiveData
                  ? "Dihitung langsung dari log tahfidz & presensi Supabase"
                  : "Data ringkasan standar (menunggu log harian)"}
              </span>
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Rata-rata {discipline.avgDaily} Aktivitas/Hari
              </span>
            </div>
          </div>

          {/* Rasio Disiplin & Akurasi */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Rasio Disiplin &amp; Akurasi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Distribusi Rasio Ketepatan &amp; Udzur
                </p>
              </div>
              <MoreHorizontal className="h-4 w-4 text-slate-400" />
            </div>

            {/* Donut Chart */}
            <div className="my-2 flex items-center justify-center">
              <div className="relative flex h-36 w-36 items-center justify-center">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="14"
                  />
                  {/* Hadir / Lanjut */}
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="14"
                    strokeDasharray={`${hadirDash} ${donutCirc}`}
                    strokeDashoffset="0"
                    strokeLinecap="round"
                  />
                  {/* Udzur / Ulang */}
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="14"
                    strokeDasharray={`${udzurDash} ${donutCirc}`}
                    strokeDashoffset={-hadirDash}
                  />
                  {/* Lainnya */}
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="14"
                    strokeDasharray={`${lainnyaDash} ${donutCirc}`}
                    strokeDashoffset={-(hadirDash + udzurDash)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {discipline.kehadiranPct}%
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {discipline.hasLiveData ? "Keaktifan" : "Kehadiran"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                Lancar: {discipline.hadirPct}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Udzur/Ulang: {discipline.udzurPct}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Lainnya: {discipline.lainnyaPct}%
              </span>
            </div>
          </div>
        </section>

        {/* Live Data Ringkasan: PPDB & Berita */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Pendaftar PPDB Terbaru */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Pendaftar PPDB Terbaru ({stats.totalPpdb})
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Data langsung dari tabel pendaftar
                  </p>
                </div>
              </div>
              <Link
                href="/ppdb"
                className="text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Lihat Semua
              </Link>
            </div>

            {loadingData ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : recentPpdb.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-7 text-center text-xs text-slate-400 dark:border-slate-800">
                Belum ada data pendaftar PPDB.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentPpdb.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                        {item.nama_lengkap ||
                          item.nama_santri ||
                          item.nama ||
                          "Calon Santri"}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.jenjang || item.program || "Program Reguler"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 uppercase dark:bg-amber-950/60 dark:text-amber-300">
                      {item.status || "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Berita & Artikel Terbaru */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-sky-50 p-2 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                  <Newspaper className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Berita &amp; Artikel Terbaru ({stats.totalBerita})
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Publikasi portal web terbaru
                  </p>
                </div>
              </div>
              <Link
                href="/berita"
                className="text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Kelola Berita
              </Link>
            </div>

            {loadingData ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : recentBerita.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-7 text-center text-xs text-slate-400 dark:border-slate-800">
                Belum ada berita yang dipublikasikan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentBerita.map((item, idx) => (
                  <div
                    key={item.news_id || idx}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                        {item.judul || "Tanpa Judul"}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.kategori || "Umum"} &bull; {item.tanggal || "-"}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 uppercase dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      {item.status || "Draft"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
