"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Clock,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

export interface HalaqahModalItem {
  halaqah_id: string;
  nama_halaqah: string;
  muhafiz: string;
  target_kurikulum: string;
  student_ids: string[];
}

export interface StudentModalItem {
  student_id: string;
  nis: string;
  name: string;
  program: string;
  juzSetCount: number;
}

export interface SesiModalItem {
  sesi_id: string;
  nama_sesi: string;
  jenis_sesi?: string;
  waktu: string;
  hari?: string;
  status: string;
}

interface HalaqahModalProps {
  open: boolean;
  initialTab?: "halaqah" | "plotting" | "matriks" | "sesi";
  onClose: () => void;
  halaqahs: HalaqahModalItem[];
  students: StudentModalItem[];
  sesiList: SesiModalItem[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function KelolaHalaqahModal({
  open,
  initialTab = "halaqah",
  onClose,
  halaqahs,
  students,
  sesiList,
  onRefresh,
  onFeedback,
}: HalaqahModalProps) {
  const [tab, setTab] = useState<"halaqah" | "plotting" | "matriks" | "sesi">(
    initialTab
  );
  const [newMuhafiz, setNewMuhafiz] = useState("");
  const [newTarget, setNewTarget] = useState("Tahfidz 30 Juz");
  const [selectedHalaqahId, setSelectedHalaqahId] = useState(
    halaqahs[0]?.halaqah_id || ""
  );

  const [editingSesiId, setEditingSesiId] = useState<string | null>(null);
  const [sesiName, setSesiName] = useState("");
  const [sesiJenis, setSesiJenis] = useState("Ziyadah (Setoran Hafalan Baru)");
  const [sesiStatus, setSesiStatus] = useState("Aktif Digunakan");
  const [sesiWaktuMulai, setSesiWaktuMulai] = useState("05:00");
  const [sesiWaktuSelesai, setSesiWaktuSelesai] = useState("06:15");
  const [sesiDays, setSesiDays] = useState<string[]>([
    "Sen",
    "Sel",
    "Rab",
    "Kam",
    "Sab",
    "Min",
  ]);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const activeHalaqah =
    halaqahs.find((h) => h.halaqah_id === selectedHalaqahId) || halaqahs[0];

  const plottedStudents = activeHalaqah
    ? students.filter(
        (s) =>
          activeHalaqah.student_ids.includes(s.student_id) ||
          activeHalaqah.student_ids.includes(s.nis)
      )
    : [];

  const unplottedStudents = activeHalaqah
    ? students.filter(
        (s) =>
          !activeHalaqah.student_ids.includes(s.student_id) &&
          !activeHalaqah.student_ids.includes(s.nis)
      )
    : [];

  async function handleAddHalaqah(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !newMuhafiz.trim()) return;

    setBusy(true);
    try {
      const id = `HLQ-${Date.now()}`;
      const { error } = await supabase.from("tahfidz_halaqah").insert({
        halaqah_id: id,
        nama_halaqah: `Halaqah ${newMuhafiz.trim()}`,
        muhafiz: newMuhafiz.trim(),
        target_kurikulum: newTarget.trim() || "Tahfidz 30 Juz",
        student_ids: [],
      });
      if (error) throw error;
      setNewMuhafiz("");
      onFeedback(`Kelompok Halaqah "${newMuhafiz.trim()}" ditambahkan.`);
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menambah halaqah.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteHalaqah(h: HalaqahModalItem) {
    if (!confirm(`Hapus kelompok "${h.nama_halaqah}"?`)) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("tahfidz_halaqah")
      .delete()
      .eq("halaqah_id", h.halaqah_id);
    if (!error) {
      onFeedback(`Halaqah "${h.nama_halaqah}" dihapus.`);
      await onRefresh();
    }
  }

  async function handleToggleStudent(studentId: string, add: boolean) {
    if (!activeHalaqah) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const nextIds = add
      ? Array.from(new Set([...activeHalaqah.student_ids, studentId]))
      : activeHalaqah.student_ids.filter((id) => id !== studentId);

    const { error } = await supabase
      .from("tahfidz_halaqah")
      .update({ student_ids: nextIds })
      .eq("halaqah_id", activeHalaqah.halaqah_id);

    if (!error) {
      await onRefresh();
    }
  }

  function startEditSesi(s: SesiModalItem) {
    setEditingSesiId(s.sesi_id);
    setSesiName(s.nama_sesi);
    setSesiJenis(s.jenis_sesi || "Ziyadah (Setoran Hafalan Baru)");
    setSesiStatus(
      s.status.toLowerCase().includes("non") ? "Nonaktif" : "Aktif Digunakan"
    );
    const match = s.waktu.match(/(\d{2}[:.]\d{2})\s*-\s*(\d{2}[:.]\d{2})/);
    if (match) {
      setSesiWaktuMulai(match[1].replace(".", ":"));
      setSesiWaktuSelesai(match[2].replace(".", ":"));
    }
    if (s.hari) {
      setSesiDays(
        s.hari
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      );
    }
  }

  async function handleAddSesi(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !sesiName.trim()) return;

    setBusy(true);
    try {
      const payload = {
        sesi_id: editingSesiId || `SESI-${Date.now()}`,
        nama_sesi: sesiName.trim(),
        jenis_sesi: sesiJenis,
        jam_mulai: sesiWaktuMulai,
        jam_selesai: sesiWaktuSelesai,
        hari_list: sesiDays,
        status: sesiStatus,
      };
      const { error } = await supabase
        .from("tahfidz_jadwal_sesi")
        .upsert(payload, { onConflict: "sesi_id" });
      if (error) throw error;
      setEditingSesiId(null);
      setSesiName("");
      onFeedback(
        editingSesiId
          ? "Jadwal sesi tahfidz berhasil diperbarui."
          : "Jadwal & sesi tahfidz ditambahkan."
      );
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyimpan sesi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSesi(sesiId: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from("tahfidz_jadwal_sesi").delete().eq("sesi_id", sesiId);
    await onRefresh();
  }

  function toggleDay(day: string) {
    setSesiDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Kelola Halaqah &amp; Plotting Santri
              </h3>
              <p className="text-[11px] text-slate-500">
                Atur kelompok halaqah, tunjuk Ustadz Muhafiz Pembina dan
                alokasikan santri binaan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 px-6 pt-3 dark:border-slate-800">
          {(
            [
              { id: "halaqah", label: "1. KELOMPOK HALAQAH", icon: Layers },
              { id: "plotting", label: "2. PLOTTING SANTRI", icon: UserPlus },
              { id: "matriks", label: "3. MATRIKS BEBAN", icon: BarChart3 },
              { id: "sesi", label: "4. JADWAL & SESI WAKTU", icon: Clock },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[11px] font-extrabold tracking-wide transition ${
                  active
                    ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
          {tab === "halaqah" && (
            <>
              <form
                onSubmit={handleAddHalaqah}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <p className="mb-3 text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">
                  + BUAT KELOMPOK HALAQAH BARU
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <input
                    type="text"
                    required
                    value={newMuhafiz}
                    onChange={(e) => setNewMuhafiz(e.target.value)}
                    placeholder="Nama Ustadz / Muhafiz Pembina *"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 sm:col-span-5"
                  />
                  <input
                    type="text"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    placeholder="Target Kurikulum Program"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 sm:col-span-4"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 sm:col-span-3"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Halaqah</span>
                  </button>
                </div>
              </form>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                    DAFTAR KELOMPOK HALAQAH AKTIF
                  </h4>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {halaqahs.length} Halaqah
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {halaqahs.map((h, idx) => (
                    <div
                      key={h.halaqah_id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-[11px] font-extrabold text-white">
                            {String.fromCharCode(65 + (idx % 26))}
                          </span>
                          <div>
                            <p className="font-extrabold text-slate-900 dark:text-white">
                              {h.muhafiz}
                            </p>
                            <span className="mt-0.5 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {h.target_kurikulum}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteHalaqah(h)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-700">
                        <span className="font-semibold text-slate-500">
                          {h.student_ids.length} Santri Binaan
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHalaqahId(h.halaqah_id);
                            setTab("plotting");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <UserPlus className="h-3 w-3 text-emerald-600" />
                          <span>Atur Santri</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "plotting" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-600">
                    Pilih Halaqah:
                  </span>
                  <select
                    value={activeHalaqah?.halaqah_id || ""}
                    onChange={(e) => setSelectedHalaqahId(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {halaqahs.map((h) => (
                      <option key={h.halaqah_id} value={h.halaqah_id}>
                        {h.muhafiz} ({h.target_kurikulum})
                      </option>
                    ))}
                  </select>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                  {plottedStudents.length} Santri Terplot
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <h4 className="mb-3 font-extrabold text-emerald-700 uppercase">
                    SANTRI TERDAFTAR ({plottedStudents.length})
                  </h4>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {plottedStudents.map((s) => (
                      <div
                        key={s.student_id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div>
                          <p className="font-bold text-slate-800 dark:text-white">
                            {s.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            NIS: {s.nis} &bull; {s.program}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleStudent(s.student_id, false)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-100"
                        >
                          <UserMinus className="h-3 w-3" />
                          Keluarkan
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <h4 className="mb-3 font-extrabold text-sky-700 uppercase">
                    TAMBAH SANTRI LAIN ({unplottedStudents.length})
                  </h4>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {unplottedStudents.map((s) => (
                      <div
                        key={s.student_id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div>
                          <p className="font-bold text-slate-800 dark:text-white">
                            {s.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            NIS: {s.nis} &bull; {s.program}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleStudent(s.student_id, true)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          <UserPlus className="h-3 w-3" />
                          Tambah
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "matriks" && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-extrabold text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                    <th className="px-4 py-3">Ustadz Muhafiz</th>
                    <th className="px-3 py-3">Kelompok Halaqah</th>
                    <th className="px-3 py-3">Binaan</th>
                    <th className="px-4 py-3">Rata-rata Capaian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {halaqahs.map((h) => {
                    const members = students.filter(
                      (s) =>
                        h.student_ids.includes(s.student_id) ||
                        h.student_ids.includes(s.nis)
                    );
                    const avg =
                      members.length > 0
                        ? (
                            members.reduce((a, b) => a + b.juzSetCount, 0) /
                            members.length
                          ).toFixed(1)
                        : "0.0";
                    return (
                      <tr key={h.halaqah_id}>
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                          {h.muhafiz}
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            {h.target_kurikulum}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-bold text-slate-700 dark:text-slate-200">
                          {members.length} Santri
                        </td>
                        <td className="px-4 py-3 font-extrabold text-emerald-600">
                          Juz {avg} / 30
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === "sesi" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddSesi}
                className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <p className="text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">
                  {editingSesiId
                    ? "EDIT JADWAL SESI"
                    : "+ TAMBAH JADWAL SESI BARU"}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={sesiName}
                    onChange={(e) => setSesiName(e.target.value)}
                    placeholder="Nama Sesi (Misal: Pagi Ba'da Subuh)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <select
                    value={sesiJenis}
                    onChange={(e) => setSesiJenis(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Ziyadah (Setoran Hafalan Baru)</option>
                    <option>Muroja&apos;ah (Pengulangan)</option>
                  </select>
                  <select
                    value={sesiStatus}
                    onChange={(e) => setSesiStatus(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Aktif Digunakan">Aktif Digunakan</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={sesiWaktuMulai}
                      onChange={(e) => setSesiWaktuMulai(e.target.value)}
                      className="w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-center dark:border-slate-700 dark:bg-slate-800"
                    />
                    <span>s/d</span>
                    <input
                      type="text"
                      value={sesiWaktuSelesai}
                      onChange={(e) => setSesiWaktuSelesai(e.target.value)}
                      className="w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-center dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(
                      (d) => (
                        <label
                          key={d}
                          className="inline-flex cursor-pointer items-center gap-1"
                        >
                          <input
                            type="checkbox"
                            checked={sesiDays.includes(d)}
                            onChange={() => toggleDay(d)}
                          />
                          <span>{d}</span>
                        </label>
                      )
                    )}
                  </div>
                  <div className="flex gap-2">
                    {editingSesiId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSesiId(null);
                          setSesiName("");
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-600 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
                    >
                      {editingSesiId ? "Update Sesi" : "+ Simpan Sesi"}
                    </button>
                  </div>
                </div>
              </form>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {sesiList.map((s, idx) => (
                  <div
                    key={s.sesi_id}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <div className="mb-1 flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          SESI {String(idx + 1).padStart(2, "0")}
                        </span>
                        <p className="font-extrabold text-slate-900 dark:text-white">
                          {s.nama_sesi}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {s.waktu}
                        {s.jenis_sesi ? ` • ${s.jenis_sesi}` : ""}
                      </p>
                      {s.hari && (
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          Hari: {s.hari}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {s.status.toLowerCase().includes("non")
                          ? "Nonaktif"
                          : "Aktif"}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditSesi(s)}
                        aria-label={`Edit ${s.nama_sesi}`}
                        className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSesi(s.sesi_id)}
                        aria-label={`Hapus ${s.nama_sesi}`}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-3.5 dark:border-slate-800">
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

interface TargetMassalModalProps {
  open: boolean;
  onClose: () => void;
  totalSantri: number;
  halaqahs: HalaqahModalItem[];
  onFeedback: (msg: string) => void;
}

export function TargetMassalModal({
  open,
  onClose,
  totalSantri,
  halaqahs,
  onFeedback,
}: TargetMassalModalProps) {
  const [scope, setScope] = useState<"ALL" | "HALAQAH">("ALL");
  const [selectedHalaqah, setSelectedHalaqah] = useState(
    halaqahs[0]?.halaqah_id || ""
  );
  const [ziyadah, setZiyadah] = useState(1);
  const [murajaah, setMurajaah] = useState(2);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("pengaturan").upsert(
        {
          key: "TAHFIDZ_TARGET_MASSAL",
          value: JSON.stringify({
            scope,
            halaqahId: scope === "HALAQAH" ? selectedHalaqah : "ALL",
            ziyadahPerSetor: ziyadah,
            murajaahPerSetor: murajaah,
            weeklyZiyadah: ziyadah * 6,
            weeklyMurajaah: murajaah * 10,
            updatedAt: new Date().toISOString(),
          }),
        },
        { onConflict: "key" }
      );
      if (error) throw error;
      onFeedback(
        `Target massal (${ziyadah} Hlm Ziyadah/sesi, ${murajaah} Hlm Muroja'ah/sesi) berhasil diterapkan.`
      );
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyimpan target.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Atur Target Capaian Massal (Bulk Edit)
              </h3>
              <p className="text-[11px] text-slate-500">
                Terapkan target Ziyadah &amp; Muroja&apos;ah serentak ke santri
                atau kelompok
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setScope("ALL")}
              className={`rounded-2xl border-2 p-3 text-center font-bold transition ${
                scope === "ALL"
                  ? "border-emerald-500 bg-emerald-50/50 text-emerald-800"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Semua Santri ({totalSantri})
            </button>
            <button
              type="button"
              onClick={() => setScope("HALAQAH")}
              className={`rounded-2xl border-2 p-3 text-center font-bold transition ${
                scope === "HALAQAH"
                  ? "border-emerald-500 bg-emerald-50/50 text-emerald-800"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Per Halaqah
            </button>
          </div>

          {scope === "HALAQAH" && (
            <select
              value={selectedHalaqah}
              onChange={(e) => setSelectedHalaqah(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold outline-none dark:border-slate-700 dark:bg-slate-800"
            >
              {halaqahs.map((h) => (
                <option key={h.halaqah_id} value={h.halaqah_id}>
                  {h.nama_halaqah} ({h.student_ids.length} santri)
                </option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-extrabold text-emerald-800">
                  TARGET ZIYADAH
                </span>
                <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  Ziyadah
                </span>
              </div>
              <input
                type="number"
                step="0.5"
                min={0.5}
                value={ziyadah}
                onChange={(e) => setZiyadah(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 font-bold outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[0.5, 1, 2, 3].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setZiyadah((prev) => prev + v)}
                    className="rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-emerald-700 shadow-2xs"
                  >
                    + {v} Hlm
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-emerald-700">
                Pekanan: <strong>{ziyadah * 6} Halaman</strong> (~
                {((ziyadah * 6) / 20).toFixed(1)} Juz)
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-extrabold text-amber-800">
                  TARGET MUROJA&apos;AH
                </span>
                <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  Muroja&apos;ah
                </span>
              </div>
              <input
                type="number"
                step="1"
                min={1}
                value={murajaah}
                onChange={(e) => setMurajaah(Number(e.target.value))}
                className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 font-bold outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[1, 2, 5, 10].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setMurajaah((prev) => prev + v)}
                    className="rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-amber-700 shadow-2xs"
                  >
                    + {v} Hlm
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-amber-700">
                Pekanan: <strong>{murajaah * 10} Halaman</strong> (~
                {((murajaah * 10) / 20).toFixed(1)} Juz)
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-amber-500 px-5 py-2 font-bold text-white shadow-sm hover:bg-amber-600"
            >
              {saving ? "Menyimpan..." : "Terapkan Target Massal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const PRESET_A = [
  30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  13, 14, 15, 16, 17, 18, 19, 20,
];
const PRESET_B = [
  30, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29,
];
const PRESET_C = Array.from({ length: 30 }, (_, i) => i + 1);

interface KurikulumModalProps {
  open: boolean;
  onClose: () => void;
  onFeedback: (msg: string) => void;
}

export function KelolaKurikulumModal({
  open,
  onClose,
  onFeedback,
}: KurikulumModalProps) {
  const [program, setProgram] = useState("Tahfidz Anak");
  const [preset, setPreset] = useState<"A" | "B" | "C">("A");
  const [juzOrder, setJuzOrder] = useState<number[]>(PRESET_A);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  function applyPreset(p: "A" | "B" | "C") {
    setPreset(p);
    setJuzOrder(p === "A" ? PRESET_A : p === "B" ? PRESET_B : PRESET_C);
  }

  function swapJuz(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= juzOrder.length) return;
    const copy = [...juzOrder];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setJuzOrder(copy);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("pengaturan").upsert(
        {
          key: "TAHFIDZ_CURRICULUM_PROGRAMS",
          value: JSON.stringify({
            [program]: { preset: `PRESET_${preset}`, order: juzOrder },
          }),
        },
        { onConflict: "key" }
      );
      if (error) throw error;
      onFeedback(`Kurikulum 30 Juz untuk "${program}" berhasil disimpan.`);
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyimpan kurikulum.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Kelola Kurikulum &amp; Urutan Setoran Hafalan
              </h3>
              <p className="text-[11px] text-slate-500">
                Atur urutan alur setoran 30 Juz Al-Qur&apos;an per Program
                Pesantren
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="flex-1 space-y-4 overflow-y-auto p-6 text-xs"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-extrabold text-slate-700 uppercase">
              PILIH PROGRAM PESANTREN:
            </span>
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold outline-none dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Tahfidz Anak</option>
              <option>Tahfidz Remaja</option>
              <option>Dewasa Putra</option>
              <option>Dewasa Putri</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => applyPreset("A")}
              className={`rounded-2xl border-2 p-3 text-left transition ${
                preset === "A"
                  ? "border-sky-500 bg-sky-50/50"
                  : "border-slate-200"
              }`}
            >
              <p className="font-extrabold text-slate-900">
                Preset A (Mundur–Maju)
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Juz 30 s/d 21, lalu Juz 1 s/d 20
              </p>
            </button>
            <button
              type="button"
              onClick={() => applyPreset("B")}
              className={`rounded-2xl border-2 p-3 text-left transition ${
                preset === "B"
                  ? "border-sky-500 bg-sky-50/50"
                  : "border-slate-200"
              }`}
            >
              <p className="font-extrabold text-slate-900">
                Preset B (Juz &apos;Amma Awal)
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Diawali Juz 30, lalu Juz 1 s/d 29
              </p>
            </button>
            <button
              type="button"
              onClick={() => applyPreset("C")}
              className={`rounded-2xl border-2 p-3 text-left transition ${
                preset === "C"
                  ? "border-sky-500 bg-sky-50/50"
                  : "border-slate-200"
              }`}
            >
              <p className="font-extrabold text-slate-900">
                Preset C (Urut Mushaf)
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Mulai urut mushaf Juz 1 s/d 30
              </p>
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-extrabold text-slate-600 uppercase">
              URUTAN 30 JUZ SETORAN
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setJuzOrder([...juzOrder].reverse())}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-bold text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="h-3 w-3" />
                Balik Urutan
              </button>
              <button
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-bold text-slate-600 hover:bg-slate-50"
              >
                Reset Default
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {juzOrder.map((juz, idx) => (
              <div
                key={`${juz}-${idx}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 text-center dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="rounded-full bg-sky-100 px-1.5 font-bold text-sky-700">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    Juz {juz}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => swapJuz(idx, -1)}
                    className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-slate-700"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <span className="text-[10px] text-slate-400">
                    Ke-{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => swapJuz(idx, 1)}
                    className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-slate-700"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-sky-600 px-5 py-2 font-bold text-white hover:bg-sky-700"
            >
              {saving ? "Menyimpan..." : "Simpan Kurikulum"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
