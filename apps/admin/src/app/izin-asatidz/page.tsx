"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { useAuth } from "@/context/AuthContext";
import { fetchEmployeesFromGas } from "@/lib/api";
import { getSupabaseClient } from "@/lib/supabase";

interface IzinAsatidzRecord {
  id_izin: string;
  nama_asatidz: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  sesi: string;
  kategori: string;
  alasan: string;
  nama_badal: string;
  status: string;
  pengasuh_approved_by: string;
  pengasuh_approved_at: string;
}

type TabKey = "ALL" | "APPROVAL" | "DELEGATIONS" | "DISETUJUI" | "DITOLAK";

export default function IzinAsatidzPage() {
  const { user } = useAuth();
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<IzinAsatidzRecord[]>([]);
  const [asatidzNames, setAsatidzNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formNama, setFormNama] = useState("");
  const [formBadal, setFormBadal] = useState("");
  const [formKategori, setFormKategori] = useState("IZIN");
  const [formSesi, setFormSesi] = useState("Semua Sesi");
  const [formMulai, setFormMulai] = useState("");
  const [formSelesai, setFormSelesai] = useState("");
  const [formAlasan, setFormAlasan] = useState("");

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [izinRes, hlRes, pegRes] = await Promise.all([
        supabase
          .from("izin_asatidz")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("tahfidz_halaqah").select("muhafiz"),
        supabase.from("pegawai").select("nama"),
      ]);

      if (!izinRes.error && Array.isArray(izinRes.data)) {
        setItems(
          izinRes.data.map((r, idx) => ({
            id_izin: String(r.id_izin || r.id || `IZA-${idx}`),
            nama_asatidz: String(r.nama_asatidz || "Asatidz"),
            tanggal_mulai: String(r.tanggal_mulai || ""),
            tanggal_selesai: String(r.tanggal_selesai || ""),
            sesi: String(r.sesi || "-"),
            kategori: String(r.kategori || "IZIN").toUpperCase(),
            alasan: String(r.alasan || ""),
            nama_badal: String(r.nama_badal || ""),
            status: String(r.status || "PENDING").toUpperCase(),
            pengasuh_approved_by: String(r.pengasuh_approved_by || ""),
            pengasuh_approved_at: String(r.pengasuh_approved_at || ""),
          }))
        );
      }

      const nameSet = new Set<string>();
      if (Array.isArray(hlRes.data)) {
        for (const h of hlRes.data) {
          if (h.muhafiz) nameSet.add(String(h.muhafiz).trim());
        }
      }
      if (Array.isArray(pegRes.data) && pegRes.data.length > 0) {
        for (const p of pegRes.data) {
          if (p.nama) nameSet.add(String(p.nama).trim());
        }
      } else {
        const gas = await fetchEmployeesFromGas().catch(() => []);
        for (const g of gas) {
          if (g.nama) nameSet.add(g.nama.trim());
        }
      }
      setAsatidzNames(Array.from(nameSet).sort());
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

  const summary = useMemo(() => {
    const total = items.length;
    const pending = items.filter((i) => i.status === "PENDING").length;
    const badal = items.filter(
      (i) => i.nama_badal && i.nama_badal.trim() !== "" && i.nama_badal !== "-"
    ).length;
    const disetujui = items.filter((i) => i.status === "DISETUJUI").length;
    const ditolak = items.filter((i) => i.status === "DITOLAK").length;
    return { total, pending, badal, disetujui, ditolak };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (activeTab === "APPROVAL" && i.status !== "PENDING") return false;
      if (
        activeTab === "DELEGATIONS" &&
        (!i.nama_badal || i.nama_badal.trim() === "" || i.nama_badal === "-")
      ) {
        return false;
      }
      if (activeTab === "DISETUJUI" && i.status !== "DISETUJUI") return false;
      if (activeTab === "DITOLAK" && i.status !== "DITOLAK") return false;
      if (q) {
        return (
          i.nama_asatidz.toLowerCase().includes(q) ||
          i.nama_badal.toLowerCase().includes(q) ||
          i.alasan.toLowerCase().includes(q) ||
          i.kategori.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, activeTab]);

  function openCreateModal() {
    const today = new Date().toISOString().slice(0, 10);
    setEditingId(null);
    setFormNama("");
    setFormBadal("");
    setFormKategori("IZIN");
    setFormSesi("Semua Sesi");
    setFormMulai(today);
    setFormSelesai(today);
    setFormAlasan("");
    setModalOpen(true);
  }

  function openEditModal(item: IzinAsatidzRecord) {
    setEditingId(item.id_izin);
    setFormNama(item.nama_asatidz);
    setFormBadal(item.nama_badal === "-" ? "" : item.nama_badal);
    setFormKategori(item.kategori);
    setFormSesi(item.sesi);
    setFormMulai(item.tanggal_mulai);
    setFormSelesai(item.tanggal_selesai || item.tanggal_mulai);
    setFormAlasan(item.alasan);
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload = {
        nama_asatidz: formNama.trim(),
        nama_badal: formBadal.trim(),
        kategori: formKategori,
        sesi: formSesi,
        tanggal_mulai: formMulai,
        tanggal_selesai: formSelesai || formMulai,
        alasan: formAlasan.trim(),
      };

      if (editingId) {
        const { error } = await supabase
          .from("izin_asatidz")
          .update(payload)
          .eq("id_izin", editingId);
        if (error) throw error;
        showToast(
          `Data izin "${payload.nama_asatidz}" berhasil diperbarui.`,
          "success"
        );
      } else {
        const { error } = await supabase.from("izin_asatidz").insert({
          id_izin: `IZA-${Date.now()}`,
          ...payload,
          status: "PENDING",
        });
        if (error) throw error;
        showToast(
          `Pengajuan izin "${payload.nama_asatidz}" berhasil dicatat.`,
          "success"
        );
      }

      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan izin.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(item: IzinAsatidzRecord, status: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("izin_asatidz")
      .update({
        status,
        pengasuh_approved_by: user?.name || user?.email || "Admin",
        pengasuh_approved_at: new Date().toISOString(),
      })
      .eq("id_izin", item.id_izin);

    if (error) {
      showToast(`Gagal memperbarui status: ${error.message}`, "error");
      return;
    }
    showToast(`Izin "${item.nama_asatidz}" diubah menjadi ${status}.`, "success");
    await loadData(false);
  }

  async function handleDelete(item: IzinAsatidzRecord) {
    const ok = await confirmAction({
      title: "Hapus Pengajuan Izin",
      message: `Hapus pengajuan izin "${item.nama_asatidz}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("izin_asatidz")
      .delete()
      .eq("id_izin", item.id_izin);
    if (error) {
      showToast(`Gagal menghapus izin: ${error.message}`, "error");
      return;
    }
    showToast(`Izin "${item.nama_asatidz}" dihapus.`, "success");
    await loadData(false);
  }

  function exportCsv() {
    if (filtered.length === 0) {
      showToast("Tidak ada data izin untuk diekspor.", "warning");
      return;
    }
    const header =
      "Asatidz,Tanggal_Mulai,Tanggal_Selesai,Sesi,Kategori,Badal,Alasan,Status,Approved_By\n";
    const body = filtered
      .map(
        (i) =>
          `"${i.nama_asatidz}","${i.tanggal_mulai}","${i.tanggal_selesai}","${i.sesi}","${i.kategori}","${i.nama_badal}","${i.alasan.replace(/"/g, '""')}","${i.status}","${i.pengasuh_approved_by}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `izin-badal-asatidz-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Data izin asatidz berhasil diekspor (.csv).", "success");
  }

  const tabs: { id: TabKey; label: string; count: number }[] = [
    { id: "ALL", label: "Semua", count: summary.total },
    { id: "APPROVAL", label: "Menunggu ACC", count: summary.pending },
    { id: "DELEGATIONS", label: "Badal & Delegasi", count: summary.badal },
    { id: "DISETUJUI", label: "Disetujui", count: summary.disetujui },
    { id: "DITOLAK", label: "Ditolak", count: summary.ditolak },
  ];

  return (
    <AdminShell title="Izin & Badal Asatidz">
      <div className="mx-auto max-w-7xl space-y-5">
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
              <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                KEPEGAWAIAN &amp; ASATIDZ
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Izin &amp; Badal Asatidz{" "}
                <span className="text-xs font-semibold text-slate-400">
                  ({summary.total})
                </span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Izin</span>
            </button>
          </div>
        </section>

        {/* Pengasuh Approval Banner */}
        {summary.pending > 0 && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-extrabold text-amber-900 dark:text-amber-300">
                  {summary.pending} Pengajuan Menunggu Persetujuan Pengasuh
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Segera tinjau dan tetapkan asatidz badal agar halaqah tetap
                  berjalan.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("APPROVAL")}
              className="rounded-xl bg-amber-500 px-3.5 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-amber-600"
            >
              Tinjau Sekarang
            </button>
          </section>
        )}

        {/* 4 Gradient KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL PENGAJUAN
              </span>
              <UserCheck className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.total}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Tercatat</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                MENUNGGU ACC
              </span>
              <Clock className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.pending}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Perlu persetujuan</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                BADAL TERPLOT
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.badal}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Memiliki pengganti
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                DISETUJUI
              </span>
              <CheckCircle2 className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.disetujui}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Ditolak: {summary.ditolak}
            </p>
          </div>
        </section>

        {/* Tab Bar + Search */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari asatidz, badal, atau alasan..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Asatidz</th>
                  <th className="px-3 py-3">Jadwal &amp; Sesi</th>
                  <th className="px-3 py-3">Kategori &amp; Alasan</th>
                  <th className="px-3 py-3">Badal / Pengganti</th>
                  <th className="px-3 py-3">Status &amp; Persetujuan</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat pengajuan izin asatidz...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Belum ada pengajuan izin asatidz pada tab ini.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr
                      key={item.id_izin}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                        {item.nama_asatidz}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <p className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {item.tanggal_mulai} → {item.tanggal_selesai}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {item.sesi}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                          {item.kategori}
                        </span>
                        <p className="mt-1 max-w-xs truncate text-[11px] text-slate-500">
                          {item.alasan || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-emerald-700 dark:text-emerald-400">
                        {item.nama_badal || "-"}
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.status === "DISETUJUI"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.status === "DITOLAK"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.pengasuh_approved_by && (
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            Oleh: {item.pengasuh_approved_by}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateStatus(item, "DISETUJUI")
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                <Check className="h-3 w-3" />
                                ACC
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateStatus(item, "DITOLAK")
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                              >
                                <XCircle className="h-3 w-3" />
                                Tolak
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit Izin / Badal"
                            aria-label="Edit izin"
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            title="Hapus"
                            aria-label="Hapus"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Catat / Edit Izin Asatidz */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId
                  ? "Edit Izin & Badal Asatidz"
                  : "Catat Izin Asatidz"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <datalist id="asatidz-name-options">
              {asatidzNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Nama Asatidz *
                  </label>
                  <input
                    type="text"
                    required
                    list="asatidz-name-options"
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="Pilih atau ketik nama..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Asatidz Badal / Pengganti
                  </label>
                  <input
                    type="text"
                    list="asatidz-name-options"
                    value={formBadal}
                    onChange={(e) => setFormBadal(e.target.value)}
                    placeholder="Opsional"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={formMulai}
                    onChange={(e) => setFormMulai(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={formSelesai}
                    onChange={(e) => setFormSelesai(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                    Kategori
                  </label>
                  <select
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="IZIN">Izin Keperluan</option>
                    <option value="SAKIT">Sakit</option>
                    <option value="DINAS">Tugas Luar / Dinas</option>
                    <option value="UZUR">Uzur Syar&apos;i</option>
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
                    <option value="Semua Sesi">Semua Sesi</option>
                    <option value="Pagi (Ba'da Subuh)">Pagi (Subuh)</option>
                    <option value="Sore (Ba'da Ashar)">Sore (Ashar)</option>
                    <option value="Malam (Ba'da Maghrib)">
                      Malam (Maghrib)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600 dark:text-slate-300">
                  Alasan / Keterangan
                </label>
                <textarea
                  rows={2}
                  value={formAlasan}
                  onChange={(e) => setFormAlasan(e.target.value)}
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
                  {saving ? "Menyimpan..." : "Simpan Izin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
