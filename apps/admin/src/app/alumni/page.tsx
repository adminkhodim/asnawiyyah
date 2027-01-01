"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

interface AlumniRecord {
  id: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  no_whatsapp: string;
  tahun_masuk: string;
  tahun_lulus: string;
  program_terakhir: string;
  kesibukan: string;
  instansi_perusahaan: string;
  kesan_pesan: string;
  alamat_lengkap: string;
  izin_publikasi: string;
}

const EMPTY_FORM: Omit<AlumniRecord, "id"> = {
  nama_lengkap: "",
  jenis_kelamin: "Laki-laki",
  no_whatsapp: "",
  tahun_masuk: "",
  tahun_lulus: "",
  program_terakhir: "",
  kesibukan: "",
  instansi_perusahaan: "",
  kesan_pesan: "",
  alamat_lengkap: "",
  izin_publikasi: "Ya",
};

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

export default function AlumniAdminPage() {
  const { showToast, confirmAction } = useUiFeedback();
  const [items, setItems] = useState<AlumniRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pubFilter, setPubFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AlumniRecord, "id">>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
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
        .from("alumni")
        .select("*")
        .order("id", { ascending: false });

      if (!error && Array.isArray(data)) {
        setItems(
          data.map((a, idx) => ({
            id: String(a.id || idx),
            nama_lengkap: String(a.nama_lengkap || a.nama || "Alumni"),
            jenis_kelamin: String(a.jenis_kelamin || "Laki-laki"),
            no_whatsapp: String(a.no_whatsapp || ""),
            tahun_masuk: String(a.tahun_masuk || ""),
            tahun_lulus: String(a.tahun_lulus || ""),
            program_terakhir: String(a.program_terakhir || ""),
            kesibukan: String(a.kesibukan || ""),
            instansi_perusahaan: String(a.instansi_perusahaan || ""),
            kesan_pesan: String(a.kesan_pesan || ""),
            alamat_lengkap: String(a.alamat_lengkap || ""),
            izin_publikasi: String(a.izin_publikasi || "Ya"),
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
    const putra = items.filter((i) =>
      i.jenis_kelamin.toLowerCase().includes("laki")
    ).length;
    const putri = total - putra;
    const publik = items.filter((i) => i.izin_publikasi === "Ya").length;
    return { total, putra, putri, publik };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (pubFilter !== "ALL" && i.izin_publikasi !== pubFilter) return false;
      if (q) {
        return (
          i.nama_lengkap.toLowerCase().includes(q) ||
          i.instansi_perusahaan.toLowerCase().includes(q) ||
          i.tahun_lulus.toLowerCase().includes(q) ||
          i.alamat_lengkap.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, pubFilter]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEditModal(item: AlumniRecord) {
    setEditingId(item.id);
    setForm({
      nama_lengkap: item.nama_lengkap,
      jenis_kelamin: item.jenis_kelamin,
      no_whatsapp: item.no_whatsapp,
      tahun_masuk: item.tahun_masuk,
      tahun_lulus: item.tahun_lulus,
      program_terakhir: item.program_terakhir,
      kesibukan: item.kesibukan,
      instansi_perusahaan: item.instansi_perusahaan,
      kesan_pesan: item.kesan_pesan,
      alamat_lengkap: item.alamat_lengkap,
      izin_publikasi: item.izin_publikasi,
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from("alumni")
          .update(form)
          .eq("id", editingId);
        if (error) throw error;
        setFeedback(`Data alumni "${form.nama_lengkap}" berhasil diperbarui.`);
      } else {
        const { error } = await supabase.from("alumni").insert(form);
        if (error) throw error;
        setFeedback(`Alumni "${form.nama_lengkap}" berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await loadData(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan data alumni.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePublikasi(item: AlumniRecord) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const next = item.izin_publikasi === "Ya" ? "Tidak" : "Ya";
    const { error } = await supabase
      .from("alumni")
      .update({ izin_publikasi: next })
      .eq("id", item.id);
    if (!error) {
      const msg = `Izin publikasi "${item.nama_lengkap}" diubah menjadi ${next}.`;
      setFeedback(msg);
      showToast(msg, "success");
      await loadData(false);
    }
  }

  async function handleDelete(item: AlumniRecord) {
    const ok = await confirmAction({
      title: "Hapus Data Alumni",
      message: `Hapus data alumni "${item.nama_lengkap}"?`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("alumni").delete().eq("id", item.id);
    if (!error) {
      const msg = `Data alumni "${item.nama_lengkap}" dihapus.`;
      setFeedback(msg);
      showToast(msg, "success");
      await loadData(false);
    }
  }

  return (
    <AdminShell title="Ikatan Alumni">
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
                Database Ikatan Alumni (HASANAH)
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Alumni</span>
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
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TOTAL ALUMNI
              </span>
              <GraduationCap className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.total}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Terdata HASANAH</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                ALUMNI PUTRA
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.putra}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Laki-laki</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                ALUMNI PUTRI
              </span>
              <Users className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.putri}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">Perempuan</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
            <div className="flex items-start justify-between">
              <span className="text-[11px] font-extrabold uppercase">
                TAMPIL PUBLIK
              </span>
              <CheckCircle2 className="h-4 w-4 text-white/80" />
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {loading ? "..." : summary.publik}
            </p>
            <p className="mt-1.5 text-[10px] text-white/85">
              Izin publikasi aktif
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama alumni, instansi, tahun lulus..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            {(["ALL", "Ya", "Tidak"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setPubFilter(st)}
                className={`rounded-xl px-3.5 py-1.5 font-bold transition ${
                  pubFilter === st
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "ALL" ? "Semua" : st === "Ya" ? "Publik" : "Privat"}
              </button>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase dark:border-slate-800 dark:bg-slate-800/40">
                  <th className="px-5 py-3">Nama Alumni</th>
                  <th className="px-3 py-3">Angkatan</th>
                  <th className="px-3 py-3">Kesibukan &amp; Instansi</th>
                  <th className="px-3 py-3">WhatsApp</th>
                  <th className="px-3 py-3">Publikasi</th>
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
                      Memuat data alumni...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Belum ada data alumni yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => (
                    <tr
                      key={a.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {a.nama_lengkap}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {a.jenis_kelamin} &bull; {a.program_terakhir || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-slate-700 dark:text-slate-300">
                        {a.tahun_masuk || "?"} – {a.tahun_lulus || "?"}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {a.kesibukan || "-"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {a.instansi_perusahaan || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        {a.no_whatsapp ? (
                          <a
                            href={formatWaLink(a.no_whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>{a.no_whatsapp}</span>
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => void togglePublikasi(a)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            a.izin_publikasi === "Ya"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {a.izin_publikasi === "Ya" ? "Publik" : "Privat"}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(a)}
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            aria-label="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(a)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Data Alumni" : "Tambah Alumni Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nama_lengkap}
                    onChange={(e) =>
                      setForm({ ...form, nama_lengkap: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    No. WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.no_whatsapp}
                    onChange={(e) =>
                      setForm({ ...form, no_whatsapp: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Gender
                  </label>
                  <select
                    value={form.jenis_kelamin}
                    onChange={(e) =>
                      setForm({ ...form, jenis_kelamin: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Laki-laki</option>
                    <option>Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Thn Masuk
                  </label>
                  <input
                    type="text"
                    value={form.tahun_masuk}
                    onChange={(e) =>
                      setForm({ ...form, tahun_masuk: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Thn Lulus
                  </label>
                  <input
                    type="text"
                    value={form.tahun_lulus}
                    onChange={(e) =>
                      setForm({ ...form, tahun_lulus: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Kesibukan
                  </label>
                  <input
                    type="text"
                    value={form.kesibukan}
                    onChange={(e) =>
                      setForm({ ...form, kesibukan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Instansi / Kampus
                  </label>
                  <input
                    type="text"
                    value={form.instansi_perusahaan}
                    onChange={(e) =>
                      setForm({ ...form, instansi_perusahaan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Kesan &amp; Pesan
                </label>
                <textarea
                  rows={2}
                  value={form.kesan_pesan}
                  onChange={(e) =>
                    setForm({ ...form, kesan_pesan: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700"
                >
                  {saving ? "Menyimpan..." : "Simpan Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
