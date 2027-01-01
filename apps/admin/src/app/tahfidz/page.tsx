"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Clock,
  Download,
  FileSpreadsheet,
  GraduationCap,
  History,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Target,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import {
  printStudentRapor,
  StudentTahfidzDetailModal,
} from "@/components/StudentTahfidzDetailModal";
import {
  KelolaHalaqahModal,
  KelolaKurikulumModal,
  TargetMassalModal,
} from "@/components/TahfidzModals";
import { useAuth } from "@/context/AuthContext";
import { fetchTahfidzSesiFromGas } from "@/lib/api";
import { getSupabaseClient } from "@/lib/supabase";

interface StudentRow {
  student_id: string;
  nis: string;
  name: string;
  gender: string;
  program: string;
}

interface HalaqahRow {
  halaqah_id: string;
  nama_halaqah: string;
  muhafiz: string;
  target_kurikulum: string;
  student_ids: string[];
}

interface LogRow {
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

interface MutabaahItem {
  student_id: string;
  nis: string;
  name: string;
  gender: string;
  program: string;
  halaqahName: string;
  muhafiz: string;
  latestLog: LogRow | null;
  juzSetCount: number;
  currentJuz: number;
  percent: number;
  weeklyZiyadahPages: number;
  weeklyMurajaahPages: number;
}

interface SesiRow {
  sesi_id: string;
  nama_sesi: string;
  jenis_sesi: string;
  waktu: string;
  hari: string;
  status: string;
}

const PRESET_A_ORDER = [
  30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  13, 14, 15, 16, 17, 18, 19, 20,
];
const PRESET_B_ORDER = [
  30, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29,
];

function parseLatestPage(halVal: string): number {
  if (!halVal) return 1;
  const parts = halVal
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n) && n > 0 && n <= 30);
  return parts.length > 0 ? Math.max(...parts) : 1;
}

export default function TahfidzMutabaahPage() {
  const { user } = useAuth();
  const { showToast } = useUiFeedback();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [halaqahs, setHalaqahs] = useState<HalaqahRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [sesiList, setSesiList] = useState<SesiRow[]>([]);
  const [curriculumMap, setCurriculumMap] = useState<
    Record<string, { order?: number[] }>
  >({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [halaqahFilter, setHalaqahFilter] = useState("ALL");
  const [kategoriFilter, setKategoriFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [muhafizFilter, setMuhafizFilter] = useState("ALL");
  const [presensiModalOpen, setPresensiModalOpen] = useState(false);
  const [presensiTanggal, setPresensiTanggal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [presensiSesi, setPresensiSesi] = useState("Pagi (Ba'da Subuh)");
  const [presensiHalaqah, setPresensiHalaqah] = useState("ALL");
  const [presensiStatuses, setPresensiStatuses] = useState<
    Record<string, string>
  >({});
  const [savingPresensi, setSavingPresensi] = useState(false);
  const [halaqahModalOpen, setHalaqahModalOpen] = useState(false);
  const [halaqahInitialTab, setHalaqahInitialTab] = useState<
    "halaqah" | "plotting" | "matriks" | "sesi"
  >("halaqah");
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [kurikulumModalOpen, setKurikulumModalOpen] = useState(false);
  const [historyStudent, setHistoryStudent] = useState<MutabaahItem | null>(
    null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [formStudentId, setFormStudentId] = useState("");
  const [formTanggal, setFormTanggal] = useState("");
  const [formSesi, setFormSesi] = useState("Pagi (Ba'da Subuh)");
  const [formTipe, setFormTipe] = useState("ZIYADAH");
  const [formJuz, setFormJuz] = useState(30);
  const [formSurah, setFormSurah] = useState("");
  const [formHalaman, setFormHalaman] = useState("1");
  const [formTotalHalaman, setFormTotalHalaman] = useState(1);
  const [formNilai, setFormNilai] = useState("MUMTAZ");
  const [formMuhafiz, setFormMuhafiz] = useState("");
  const [formCatatan, setFormCatatan] = useState("");

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [stRes, hlRes, ssRes, curRes] = await Promise.all([
        supabase
          .from("students")
          .select("student_id, nis, name, gender, program")
          .order("name", { ascending: true }),
        supabase
          .from("tahfidz_halaqah")
          .select("*")
          .order("created_at", { ascending: true }),
        supabase
          .from("tahfidz_jadwal_sesi")
          .select("*")
          .order("sesi_id", { ascending: true }),
        supabase
          .from("pengaturan")
          .select("value")
          .eq("key", "TAHFIDZ_CURRICULUM_PROGRAMS")
          .maybeSingle(),
      ]);

      // Paginate tahfidz_logs in chunks of 1000 to bypass Supabase PostgREST 1000-row max_rows limit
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
      const lgRes = { error: null, data: allLogRows };

      if (curRes.data?.value) {
        try {
          const parsed =
            typeof curRes.data.value === "string"
              ? JSON.parse(curRes.data.value)
              : curRes.data.value;
          if (parsed && typeof parsed === "object") {
            setCurriculumMap(parsed as Record<string, { order?: number[] }>);
          }
        } catch {
          // ignore malformed curriculum JSON
        }
      }

      if (!ssRes.error && Array.isArray(ssRes.data) && ssRes.data.length > 0) {
        setSesiList(
          ssRes.data.map((s, idx) => {
            const jm = String(s.jam_mulai || "05:00").substring(0, 5);
            const js = String(s.jam_selesai || "06:15").substring(0, 5);
            const hari = Array.isArray(s.hari_list)
              ? s.hari_list.join(", ")
              : String(s.hari_list || s.hari || "");
            return {
              sesi_id: String(s.sesi_id || `SESI-${idx + 1}`),
              nama_sesi: String(s.nama_sesi || s.nama || "Sesi Tahfidz"),
              jenis_sesi: String(s.jenis_sesi || "Ziyadah"),
              waktu: s.jam_mulai ? `${jm} - ${js} WIB` : String(s.waktu || "-"),
              hari,
              status: String(s.status || "Aktif"),
            };
          })
        );
      } else {
        const gasSesi = await fetchTahfidzSesiFromGas();
        if (gasSesi.length > 0) {
          setSesiList(gasSesi);
        } else {
          setSesiList([
            {
              sesi_id: "SESI-20260912-1109",
              nama_sesi: "Pagi (Ba'da Subuh)",
              jenis_sesi: "Muroja'ah (Pengulangan)",
              waktu: "05:00 - 06:15 WIB",
              hari: "Sen, Sel, Rab, Kam, Sab",
              status: "Aktif",
            },
            {
              sesi_id: "SESI-20260912-1110",
              nama_sesi: "Sore (Ba'da Ashar)",
              jenis_sesi: "Muroja'ah (Pengulangan)",
              waktu: "15:30 - 16:30 WIB",
              hari: "Sen, Sel, Rab, Kam, Sab",
              status: "Aktif",
            },
            {
              sesi_id: "SESI-20260912-1112",
              nama_sesi: "Malam (Ba'da magrib)",
              jenis_sesi: "Ziyadah (Setoran Hafalan Baru)",
              waktu: "18:00 - 19:30 WIB",
              hari: "Sen, Sel, Rab, Jum, Sab, Min",
              status: "Aktif",
            },
          ]);
        }
      }

      if (!stRes.error && Array.isArray(stRes.data)) {
        setStudents(
          stRes.data.map((s) => ({
            student_id: String(s.student_id || ""),
            nis: String(s.nis || ""),
            name: String(s.name || "Santri"),
            gender: String(s.gender || "PUTRA"),
            program: String(s.program || "Tahfidz"),
          }))
        );
      }

      if (!hlRes.error && Array.isArray(hlRes.data)) {
        setHalaqahs(
          hlRes.data.map((h, idx) => {
            const ids = Array.isArray(h.student_ids)
              ? h.student_ids.map((x: unknown) => String(x).trim())
              : typeof h.student_ids === "string"
              ? h.student_ids
                  .split(",")
                  .map((x: string) => x.trim())
                  .filter(Boolean)
              : [];
            return {
              halaqah_id: String(h.halaqah_id || `HLQ-${idx}`),
              nama_halaqah: String(
                h.nama_halaqah || `Halaqah ${h.muhafiz || idx + 1}`
              ),
              muhafiz: String(h.muhafiz || "Ustadz Pembina"),
              target_kurikulum: String(h.target_kurikulum || "Tahfidz 30 Juz"),
              student_ids: ids,
            };
          })
        );
      }

      if (!lgRes.error && Array.isArray(lgRes.data)) {
        setLogs(
          lgRes.data.map((l, idx) => ({
            log_id: String(l.log_id || `LOG-${idx}`),
            student_id: String(l.student_id || ""),
            nis: String(l.nis || ""),
            tanggal: String(l.tanggal || ""),
            sesi: String(l.sesi || "Pagi (Ba'da Subuh)"),
            tipe: String(l.tipe || "ZIYADAH").toUpperCase(),
            juz: Number(l.juz) || 30,
            surah: String(l.surah || `Juz ${l.juz || 30}`),
            halaman_list: String(l.halaman_list || ""),
            total_halaman: Number(l.total_halaman) || 1,
            nilai: String(l.nilai || "MUMTAZ").toUpperCase(),
            muhafiz: String(l.muhafiz || "Ustadz Pembina"),
            status_setoran: String(l.status_setoran || "LULUS").toUpperCase(),
          }))
        );
      }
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

  const mutabaahList = useMemo<MutabaahItem[]>(() => {
    const studentHalaqah = new Map<string, HalaqahRow>();
    for (const h of halaqahs) {
      for (const sid of h.student_ids) {
        studentHalaqah.set(sid, h);
        studentHalaqah.set(sid.toLowerCase(), h);
      }
    }

    const logsByStudent = new Map<string, LogRow[]>();
    for (const l of logs) {
      if (l.student_id) {
        const arr = logsByStudent.get(l.student_id) || [];
        arr.push(l);
        logsByStudent.set(l.student_id, arr);
      }
      if (l.nis) {
        const arr = logsByStudent.get(l.nis) || [];
        arr.push(l);
        logsByStudent.set(l.nis, arr);
      }
    }

    const getRank = (juz: number, prog: string): number => {
      const p = prog.trim();
      const matchKey = Object.keys(curriculumMap).find(
        (k) => k.toLowerCase() === p.toLowerCase()
      );
      if (matchKey && Array.isArray(curriculumMap[matchKey]?.order)) {
        const idx = curriculumMap[matchKey].order!.indexOf(juz);
        if (idx !== -1) return idx;
      }
      const order = p.toLowerCase().includes("remaja")
        ? PRESET_B_ORDER
        : PRESET_A_ORDER;
      const idx = order.indexOf(juz);
      return idx !== -1 ? idx : 0;
    };

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return students.map((s) => {
      const h =
        studentHalaqah.get(s.student_id) ||
        studentHalaqah.get(s.nis) ||
        null;
      const stLogs =
        logsByStudent.get(s.student_id) || logsByStudent.get(s.nis) || [];
      let maxRank = -1;
      let currentJuz = 30;
      let currentHal = 1;
      let hasZiyadah = false;
      let weeklyZ = 0;
      let weeklyM = 0;

      for (const l of stLogs) {
        if (l.tipe === "ZIYADAH" && l.status_setoran !== "ULANG") {
          hasZiyadah = true;
          const j = l.juz || 30;
          const r = getRank(j, s.program);
          const hal = parseLatestPage(l.halaman_list);
          if (r > maxRank || (r === maxRank && hal > currentHal)) {
            maxRank = r;
            currentJuz = j;
            currentHal = hal;
          }
        }
        if (l.tanggal && new Date(l.tanggal) >= sevenDaysAgo) {
          if (l.tipe === "MURAJAAH") weeklyM += l.total_halaman;
          else weeklyZ += l.total_halaman;
        }
      }

      if (!hasZiyadah) {
        const latest = stLogs[0];
        if (latest && latest.juz) {
          currentJuz = latest.juz;
          currentHal = parseLatestPage(latest.halaman_list);
          maxRank = getRank(currentJuz, s.program);
        } else {
          currentJuz = 30;
          currentHal = 1;
          maxRank = 0;
        }
      }

      const totalTuntasPages = Math.min(600, maxRank * 20 + currentHal);
      const juzCompleted = maxRank + (currentHal >= 20 ? 1 : currentHal / 20);
      const percent = Math.min(
        100,
        Math.max(1, Math.round((totalTuntasPages / 600) * 100))
      );

      return {
        ...s,
        halaqahName: h?.nama_halaqah || "Belum Terplot",
        muhafiz: h?.muhafiz || stLogs[0]?.muhafiz || "-",
        latestLog: stLogs[0] || null,
        juzSetCount: juzCompleted,
        currentJuz,
        percent,
        weeklyZiyadahPages: weeklyZ,
        weeklyMurajaahPages: weeklyM,
      };
    });
  }, [students, halaqahs, logs, curriculumMap]);

  const summary = useMemo(() => {
    const inHalaqah = mutabaahList.filter(
      (m) => m.halaqahName !== "Belum Terplot"
    );
    const totalSantriAktif =
      inHalaqah.length > 0 ? inHalaqah.length : mutabaahList.length;
    const avgJuz =
      mutabaahList.length > 0
        ? (
            mutabaahList.reduce((acc, m) => acc + m.juzSetCount, 0) /
            mutabaahList.length
          ).toFixed(1)
        : "0.0";
    const weeklyZiyadah = mutabaahList.reduce(
      (acc, m) => acc + m.weeklyZiyadahPages,
      0
    );
    const weeklyMurajaah = mutabaahList.reduce(
      (acc, m) => acc + m.weeklyMurajaahPages,
      0
    );
    const targetZ = Math.max(1, totalSantriAktif * 5);
    const targetM = Math.max(1, totalSantriAktif * 10);
    const pctZ = Math.min(100, Math.round((weeklyZiyadah / targetZ) * 100));
    const pctM = Math.min(100, Math.round((weeklyMurajaah / targetM) * 100));

    return {
      totalSantriAktif,
      avgJuz,
      weeklyZiyadah,
      weeklyMurajaah,
      pctZ,
      pctM,
    };
  }, [mutabaahList]);

  const muhafizOptions = useMemo(
    () =>
      Array.from(
        new Set(halaqahs.map((h) => h.muhafiz).filter(Boolean))
      ).sort(),
    [halaqahs]
  );

  const kategoriOptions = useMemo(
    () =>
      Array.from(
        new Set(students.map((s) => s.program).filter(Boolean))
      ).sort(),
    [students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mutabaahList.filter((m) => {
      if (halaqahFilter !== "ALL" && m.halaqahName !== halaqahFilter) {
        return false;
      }
      if (kategoriFilter !== "ALL" && m.program !== kategoriFilter) {
        return false;
      }
      if (muhafizFilter !== "ALL" && m.muhafiz !== muhafizFilter) return false;
      if (statusFilter === "SUDAH_SETOR" && !m.latestLog) return false;
      if (statusFilter === "BELUM_SETOR" && m.latestLog) return false;
      if (q) {
        return (
          m.name.toLowerCase().includes(q) ||
          m.nis.toLowerCase().includes(q) ||
          m.halaqahName.toLowerCase().includes(q) ||
          m.muhafiz.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    mutabaahList,
    halaqahFilter,
    kategoriFilter,
    muhafizFilter,
    statusFilter,
    search,
  ]);

  const presensiStudents = useMemo(() => {
    if (presensiHalaqah === "ALL") return mutabaahList;
    return mutabaahList.filter((m) => m.halaqahName === presensiHalaqah);
  }, [mutabaahList, presensiHalaqah]);

  async function handleSavePresensi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || presensiStudents.length === 0) return;

    setSavingPresensi(true);
    try {
      const rows = presensiStudents.map((s) => ({
        student_id: s.student_id,
        nis: s.nis,
        tanggal: presensiTanggal,
        sesi: presensiSesi,
        status: presensiStatuses[s.student_id] || "HADIR",
        keterangan: "",
        pencatat: user?.name || "Admin",
      }));

      const { error } = await supabase.from("tahfidz_presensi").insert(rows);
      if (error) throw error;

      setFeedback(
        `Presensi ${rows.length} santri (${presensiSesi}, ${presensiTanggal}) berhasil disimpan.`
      );
      setPresensiModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan presensi halaqah.",
        "error"
      );
    } finally {
      setSavingPresensi(false);
    }
  }

  function openCatatModal(presetStudentId = "", presetMuhafiz = "") {
    setFormStudentId(presetStudentId || students[0]?.student_id || "");
    setFormTanggal(new Date().toISOString().slice(0, 10));
    setFormSesi("Pagi (Ba'da Subuh)");
    setFormTipe("ZIYADAH");
    setFormJuz(30);
    setFormSurah("");
    setFormHalaman("1");
    setFormTotalHalaman(1);
    setFormNilai("MUMTAZ");
    setFormMuhafiz(
      presetMuhafiz && presetMuhafiz !== "-"
        ? presetMuhafiz
        : user?.name || "Ustadz Pembina"
    );
    setFormCatatan("");
    setModalOpen(true);
  }

  async function handleCreateLog(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    const student = students.find((s) => s.student_id === formStudentId);
    if (!supabase || !student) return;

    setSaving(true);
    try {
      const { error } = await supabase.from("tahfidz_logs").insert({
        log_id: `THZ-${Date.now()}`,
        student_id: student.student_id,
        student_name: student.name,
        nis: student.nis,
        gender: student.gender.toUpperCase().startsWith("P") ? "P" : "L",
        tanggal: formTanggal,
        sesi: formSesi,
        tipe: formTipe,
        juz: Number(formJuz) || 30,
        surah: formSurah.trim() || `Juz ${formJuz}`,
        halaman_list: formHalaman.trim(),
        total_halaman: Number(formTotalHalaman) || 1,
        nilai: formNilai,
        muhafiz: formMuhafiz.trim() || "Ustadz Pembina",
        catatan: formCatatan.trim(),
        status_setoran: "LULUS",
        satuan: "HALAMAN",
        created_at: new Date().toISOString(),
      });
      if (error) throw error;

      setFeedback(`Setoran "${student.name}" berhasil dicatat.`);
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan setoran tahfidz.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function exportExcel() {
    const rowsHtml = filtered
      .map(
        (m, i) =>
          `<tr><td>${i + 1}</td><td>${m.nis}</td><td>${m.name}</td><td>${m.program}</td><td>${m.halaqahName}</td><td>${m.muhafiz}</td><td>${m.juzSetCount}/30 Juz</td><td>${
            m.latestLog ? `Juz ${m.latestLog.juz} - ${m.latestLog.surah}` : "-"
          }</td></tr>`
      )
      .join("");
    const html = `<html><head><meta charset="utf-8"/></head><body><table border="1"><thead><tr><th>No</th><th>NIS</th><th>Nama Santri</th><th>Program</th><th>Halaqah</th><th>Muhafiz</th><th>Capaian</th><th>Setoran Terakhir</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
    const blob = new Blob([html], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mutabaah-tahfidz-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const header = "NIS,Nama Santri,Program,Halaqah,Muhafiz,Juz Selesai,Setoran Terakhir\n";
    const body = filtered
      .map(
        (m) =>
          `"${m.nis}","${m.name}","${m.program}","${m.halaqahName}","${m.muhafiz}",${m.juzSetCount},"${
            m.latestLog ? `Juz ${m.latestLog.juz} - ${m.latestLog.surah}` : "-"
          }"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mutabaah-tahfidz-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell title="Tahfidz Qur'an">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header Bar */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                  Tahfidz Al-Qur&apos;an (30 Juz)
                </h1>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Mutaba&apos;ah &amp; Capaian
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pencatatan mutaba&apos;ah ziyadah, muraja&apos;ah, dan capaian
                hafalan 30 Juz santri.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5 text-slate-600" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak</span>
            </button>
            <button
              type="button"
              onClick={() => openCatatModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Setoran</span>
            </button>
          </div>
        </section>

        {feedback && (
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 4 Gradient KPI Cards matching screenshot */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL SANTRI AKTIF
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.totalSantriAktif}
              </span>
              <span className="text-xs font-bold text-white/90">Santri ↑</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Terplot dalam halaqah
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                Data Induk
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                RATA-RATA HAFALAN
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold">
                {loading ? "..." : summary.avgJuz}
              </span>
              <span className="text-xs font-bold text-white/90">Juz</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Capaian per santri
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-indigo-700">
                Hafalan Aktif
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-fuchsia-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                CAPAIAN ZIYADAH PEKAN INI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <BookOpen className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold">
                  {loading ? "..." : summary.weeklyZiyadah}
                </span>
                <span className="text-xs font-bold text-white/90">Hlm ↑</span>
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold">
                {summary.pctZ}% Tuntas
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <div
                style={{ width: `${summary.pctZ}%` }}
                className="h-full rounded-full bg-white"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Target Setoran Santri
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-pink-600">
                Ziyadah
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                CAPAIAN MUROJA&apos;AH PEKAN INI
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">
                <RefreshCw className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold">
                  {loading ? "..." : summary.weeklyMurajaah}
                </span>
                <span className="text-xs font-bold text-white/90">Hlm ↑</span>
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold">
                {summary.pctM}% Tuntas
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <div
                style={{ width: `${summary.pctM}%` }}
                className="h-full rounded-full bg-white"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-[10px] text-white/85">
                Sabqi &amp; Manzil Rotasi
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-orange-600">
                Muroja&apos;ah
              </span>
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari santri, NIS, halaqah, muhafiz..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={halaqahFilter}
            onChange={(e) => setHalaqahFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Halaqah</option>
            {halaqahs.map((h) => (
              <option key={h.halaqah_id} value={h.nama_halaqah}>
                {h.nama_halaqah}
              </option>
            ))}
          </select>

          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Kategori</option>
            {kategoriOptions.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Status</option>
            <option value="SUDAH_SETOR">Sudah Setor</option>
            <option value="BELUM_SETOR">Belum Ada Log</option>
          </select>

          <select
            value={muhafizFilter}
            onChange={(e) => setMuhafizFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Muhafiz</option>
            {muhafizOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setHalaqahInitialTab("halaqah");
              setHalaqahModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Kelola Halaqah ({halaqahs.length})</span>
          </button>

          <div className="flex w-full flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setHalaqahInitialTab("sesi");
                setHalaqahModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>Jadwal &amp; Sesi</span>
            </button>
            <button
              type="button"
              onClick={() => setTargetModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Target className="h-3.5 w-3.5" />
              <span>Target Massal</span>
            </button>
            <button
              type="button"
              onClick={() => setPresensiModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>Presensi Halaqah</span>
            </button>
            <button
              type="button"
              onClick={() => setKurikulumModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Kelola Kurikulum</span>
            </button>
          </div>
        </section>

        {/* Table: MUTABA'AH HAFALAN SANTRI */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-slate-200">
                MUTABA&apos;AH HAFALAN SANTRI
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {filtered.length} Santri
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Santri &amp; Halaqah</th>
                  <th className="px-3 py-3">Target Capaian</th>
                  <th className="px-3 py-3">Setoran Terakhir</th>
                  <th className="px-3 py-3">Status &amp; Nilai</th>
                  <th className="px-3 py-3">Progress (0 - 30 Juz)</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Memuat data mutaba&apos;ah tahfidz...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-slate-400"
                    >
                      Tidak ada santri yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((m) => {
                    const pct = m.percent;
                    const initials = m.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr
                        key={m.student_id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              {initials}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">
                                {m.name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                NIS: {m.nis || "-"} &bull;{" "}
                                <span className="font-semibold text-sky-600">
                                  {m.program}
                                </span>
                              </p>
                              <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                &bull; {m.halaqahName}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="space-y-1 text-[10px]">
                            <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              Z: 1 Hlm/Setor
                            </span>
                            <br />
                            <span className="inline-block rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                              M: 2 Hlm/Setor
                            </span>
                            <p className="text-slate-400">
                              Pekan: {m.weeklyZiyadahPages + m.weeklyMurajaahPages}{" "}
                              Hlm
                            </p>
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          {m.latestLog ? (
                            <div>
                              <p className="font-bold text-emerald-700 dark:text-emerald-400">
                                Juz {m.latestLog.juz} &bull; {m.latestLog.surah}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {m.latestLog.total_halaman} Hlm &bull;{" "}
                                {m.latestLog.sesi}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {m.latestLog.tanggal} &bull;{" "}
                                {m.latestLog.muhafiz}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              Belum ada setoran
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          {m.latestLog ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                                  {m.latestLog.tipe}
                                </span>
                                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  ✓ {m.latestLog.status_setoran}
                                </span>
                              </div>
                              <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                Nilai: {m.latestLog.nilai}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="w-40 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                Juz {m.currentJuz} /30
                              </span>
                              <span className="font-bold text-emerald-600">
                                {pct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full rounded-full bg-emerald-500"
                              />
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openCatatModal(m.student_id, m.muhafiz)
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-emerald-700"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Catat</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryStudent(m)}
                              title="Riwayat Mutaba'ah"
                              aria-label={`Riwayat Mutaba'ah ${m.name}`}
                              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              <History className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => printStudentRapor(m, logs)}
                              title="Cetak Rapor Tahfidz"
                              aria-label={`Cetak Rapor ${m.name}`}
                              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              <Printer className="h-3.5 w-3.5" />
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
        </section>
      </div>

      <KelolaHalaqahModal
        key={`${halaqahInitialTab}-${halaqahModalOpen}`}
        open={halaqahModalOpen}
        initialTab={halaqahInitialTab}
        onClose={() => setHalaqahModalOpen(false)}
        halaqahs={halaqahs}
        students={mutabaahList}
        sesiList={sesiList}
        onRefresh={() => loadData(false)}
        onFeedback={(msg) => setFeedback(msg)}
      />

      <TargetMassalModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        totalSantri={summary.totalSantriAktif}
        halaqahs={halaqahs}
        onFeedback={(msg) => setFeedback(msg)}
      />

      <KelolaKurikulumModal
        open={kurikulumModalOpen}
        onClose={() => setKurikulumModalOpen(false)}
        onFeedback={(msg) => setFeedback(msg)}
      />

      <StudentTahfidzDetailModal
        student={historyStudent}
        logs={logs}
        onClose={() => setHistoryStudent(null)}
        onOpenCatat={(sid, muhafiz) => openCatatModal(sid, muhafiz)}
        onOpenTarget={() => setTargetModalOpen(true)}
      />

      {/* Modal Presensi Halaqah Massal */}
      {presensiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Presensi Halaqah Massal
                </h3>
                <p className="text-[11px] text-slate-500">
                  Catat kehadiran santri sekaligus ke tabel tahfidz_presensi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPresensiModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSavePresensi}
              className="flex min-h-0 flex-1 flex-col gap-3 text-xs"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="date"
                  required
                  value={presensiTanggal}
                  onChange={(e) => setPresensiTanggal(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
                <select
                  value={presensiSesi}
                  onChange={(e) => setPresensiSesi(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  {sesiList.length > 0 ? (
                    sesiList.map((s) => (
                      <option key={s.sesi_id} value={s.nama_sesi}>
                        {s.nama_sesi}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Pagi (Ba'da Subuh)">
                        Pagi (Ba&apos;da Subuh)
                      </option>
                      <option value="Sore (Ba'da Ashar)">
                        Sore (Ba&apos;da Ashar)
                      </option>
                      <option value="Malam (Ba'da Maghrib)">
                        Malam (Ba&apos;da Maghrib)
                      </option>
                    </>
                  )}
                </select>
                <select
                  value={presensiHalaqah}
                  onChange={(e) => setPresensiHalaqah(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="ALL">Semua Halaqah</option>
                  {halaqahs.map((h) => (
                    <option key={h.halaqah_id} value={h.nama_halaqah}>
                      {h.nama_halaqah}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-[10px] font-extrabold text-slate-400 uppercase dark:bg-slate-800">
                    <tr>
                      <th className="px-3.5 py-2.5">Santri</th>
                      <th className="px-3.5 py-2.5">Halaqah</th>
                      <th className="px-3.5 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {presensiStudents.map((s) => (
                      <tr key={s.student_id}>
                        <td className="px-3.5 py-2 font-bold text-slate-800 dark:text-slate-100">
                          {s.name}
                          <p className="text-[10px] font-normal text-slate-400">
                            {s.nis || s.student_id}
                          </p>
                        </td>
                        <td className="px-3.5 py-2 text-[11px] text-slate-500">
                          {s.halaqahName}
                        </td>
                        <td className="px-3.5 py-2 text-right">
                          <select
                            value={presensiStatuses[s.student_id] || "HADIR"}
                            onChange={(e) =>
                              setPresensiStatuses((prev) => ({
                                ...prev,
                                [s.student_id]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <option value="HADIR">HADIR</option>
                            <option value="SAKIT">SAKIT</option>
                            <option value="IZIN">IZIN</option>
                            <option value="PULANG">PULANG</option>
                            <option value="ALPA">ALPA</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  {presensiStudents.length} santri akan dicatat
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPresensiModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPresensi}
                    className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {savingPresensi ? "Menyimpan..." : "Simpan Presensi"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Catat Setoran */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Catat Setoran Tahfidz
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLog} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Pilih Santri
                  </label>
                  <select
                    required
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {students.map((s) => (
                      <option key={s.student_id} value={s.student_id}>
                        {s.name} ({s.nis || s.student_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal Setoran
                  </label>
                  <input
                    type="date"
                    required
                    value={formTanggal}
                    onChange={(e) => setFormTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tipe
                  </label>
                  <select
                    value={formTipe}
                    onChange={(e) => setFormTipe(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="ZIYADAH">Ziyadah</option>
                    <option value="MURAJAAH">Muraja&apos;ah</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Sesi
                  </label>
                  <select
                    value={formSesi}
                    onChange={(e) => setFormSesi(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Pagi (Ba'da Subuh)">Pagi (Subuh)</option>
                    <option value="Sore (Ba'da Ashar)">Sore (Ashar)</option>
                    <option value="Malam (Ba'da Maghrib)">
                      Malam (Maghrib)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Nilai
                  </label>
                  <select
                    value={formNilai}
                    onChange={(e) => setFormNilai(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="MUMTAZ">Mumtaz</option>
                    <option value="JAYYID JIDDAN">Jayyid Jiddan</option>
                    <option value="JAYYID">Jayyid</option>
                    <option value="MAQBUL">Maqbul</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Juz (1–30)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={formJuz}
                    onChange={(e) => setFormJuz(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Surah
                  </label>
                  <input
                    type="text"
                    value={formSurah}
                    onChange={(e) => setFormSurah(e.target.value)}
                    placeholder="Contoh: An-Naba"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Jumlah Halaman
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formTotalHalaman}
                    onChange={(e) =>
                      setFormTotalHalaman(Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Nomor Halaman
                  </label>
                  <input
                    type="text"
                    value={formHalaman}
                    onChange={(e) => setFormHalaman(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Muhafiz / Pembina
                  </label>
                  <input
                    type="text"
                    value={formMuhafiz}
                    onChange={(e) => setFormMuhafiz(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Catatan Pembina
                </label>
                <textarea
                  rows={2}
                  value={formCatatan}
                  onChange={(e) => setFormCatatan(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Setoran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
