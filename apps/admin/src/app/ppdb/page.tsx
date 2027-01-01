"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Download,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface PpdbRecord {
  id: string;
  no_urut: string;
  nisn: string;
  nama: string;
  email: string;
  no_hp: string;
  asal_sekolah: string;
  nama_ortu_wali: string;
  alamat: string;
  status: string;
  hasil: string;
  tanggal_daftar: string;
}

function formatWaLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "#";
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
    ? digits
    : `62${digits}`;
  return `https://wa.me/${intl}`;
}

export default function PpdbAdminPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<PpdbRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("pendaftar")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((r, idx) => ({
            id: String(r.id || `PPDB-${idx}`),
            no_urut: String(r.no_urut || idx + 1),
            nisn: String(r.nisn || ""),
            nama: String(r.nama || r.nama_lengkap || "Calon Santri"),
            email: String(r.email || ""),
            no_hp: String(r.no_wa || r.whatsapp || r.no_hp || r.telepon || ""),
            asal_sekolah: String(r.asal_sekolah || r.program || ""),
            nama_ortu_wali: String(r.wali || r.nama_ortu_wali || ""),
            alamat: String(r.alamat || ""),
            status: String(r.status || "Pending"),
            hasil: String(r.hasil || ""),
            tanggal_daftar: String(
              r.tanggal_daftar || r.timestamp || r.created_at || ""
            ).slice(0, 10),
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

  const summary = useMemo(() => {
    const total = items.length;
    const menunggu = items.filter((i) =>
      i.status.toLowerCase().includes("menunggu") ||
      i.status.toLowerCase().includes("pending")
    ).length;
    const lolos = items.filter(
      (i) => i.status.toLowerCase() === "lolos"
    ).length;
    const tidakLolos = items.filter((i) =>
      i.status.toLowerCase().includes("tidak")
    ).length;
    return { total, menunggu, lolos, tidakLolos };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (
        statusFilter !== "ALL" &&
        i.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        return (
          i.nama.toLowerCase().includes(q) ||
          i.nisn.toLowerCase().includes(q) ||
          i.asal_sekolah.toLowerCase().includes(q) ||
          i.nama_ortu_wali.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter]);

  async function updateStatus(item: PpdbRecord, status: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("pendaftar")
      .update({ status })
      .eq("id", item.id);

    if (error) {
      showToast(`Gagal memperbarui status: ${error.message}`, "error");
      return;
    }
    const msg = `Status pendaftar "${item.nama}" diubah menjadi ${status}.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  async function handleDelete(item: PpdbRecord) {
    const ok = await confirmAction({
      title: "Hapus Pendaftar PPDB",
      message: `Hapus data pendaftar "${item.nama}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("pendaftar")
      .delete()
      .eq("id", item.id);

    if (error) {
      showToast(`Gagal menghapus pendaftar: ${error.message}`, "error");
      return;
    }
    const msg = `Data pendaftar "${item.nama}" dihapus.`;
    setFeedback(msg);
    showToast(msg, "success");
    await loadData(false);
  }

  function exportCsv() {
    const header =
      "No Urut,NISN,Nama,Asal Sekolah,Wali,No HP,Email,Status,Tanggal Daftar\n";
    const body = filtered
      .map(
        (i) =>
          `"${i.no_urut}","${i.nisn}","${i.nama}","${i.asal_sekolah}","${i.nama_ortu_wali}","${i.no_hp}","${i.email}","${i.status}","${i.tanggal_daftar}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pendaftar-ppdb-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell title="Pendaftar PPDB">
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
                LAYANAN &amp; PENERIMAAN
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Data Pendaftar PPDB
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </section>

        {feedback && (
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="rounded p-1 hover:bg-emerald-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TOTAL PENDAFTAR
              </span>
              <UserPlus className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.total}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Terdaftar di portal PPDB
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                MENUNGGU SELEKSI
              </span>
              <Clock className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.menunggu}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Perlu verifikasi panitia
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                LOLOS / DITERIMA
              </span>
              <CheckCircle2 className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.lolos}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Calon santri diterima
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold tracking-wider text-white/90 uppercase">
                TIDAK LOLOS
              </span>
              <XCircle className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.tidakLolos}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Tidak memenuhi</p>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NISN, asal sekolah, wali..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(["ALL", "Menunggu", "Lolos", "Tidak Lolos"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3.5 py-1.5 font-bold transition ${
                  statusFilter === st
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "ALL" ? "Semua" : st}
              </button>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">No</th>
                  <th className="px-3 py-3">Calon Santri</th>
                  <th className="px-3 py-3">Asal Sekolah</th>
                  <th className="px-3 py-3">Wali &amp; Kontak</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi Seleksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat data pendaftar PPDB...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Belum ada pendaftar PPDB yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-500">
                        #{item.no_urut}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {item.nama}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          NISN: {item.nisn || "-"} &bull;{" "}
                          {item.tanggal_daftar || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300">
                        {item.asal_sekolah || "-"}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.nama_ortu_wali || "-"}
                        </p>
                        {item.no_hp && (
                          <a
                            href={formatWaLink(item.no_hp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>{item.no_hp}</span>
                          </a>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.status === "Lolos"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.status === "Tidak Lolos"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void updateStatus(item, "Lolos")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <Check className="h-3 w-3" />
                            Lolos
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateStatus(item, "Tidak Lolos")
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3 w-3" />
                            Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            aria-label="Hapus"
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
    </AdminShell>
  );
}
