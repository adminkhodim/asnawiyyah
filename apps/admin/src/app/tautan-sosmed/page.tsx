"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Save, SlidersHorizontal } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { getSupabaseClient } from "@/lib/supabase";

const SOCIAL_FIELDS = [
  {
    key: "video_highlight",
    label: "Video Highlight (Youtube Embed URL)",
    required: true,
    placeholder: "https://www.youtube.com/embed/...",
  },
  {
    key: "link_instagram",
    label: "Instagram Profil URL",
    required: false,
    placeholder: "https://instagram.com/...",
  },
  {
    key: "link_youtube",
    label: "YouTube Channel URL",
    required: false,
    placeholder: "https://youtube.com/...",
  },
  {
    key: "link_facebook",
    label: "Facebook Page URL",
    required: false,
    placeholder: "https://facebook.com/...",
  },
] as const;

export default function TautanSosmedPage() {
  const { showToast } = useUiFeedback();
  const [values, setValues] = useState<Record<string, string>>({
    video_highlight: "",
    link_instagram: "",
    link_youtube: "",
    link_facebook: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("pengaturan")
        .select("key, value")
        .in("key", [
          "video_highlight",
          "link_instagram",
          "link_youtube",
          "link_facebook",
        ]);

      if (!error && Array.isArray(data)) {
        const next: Record<string, string> = {
          video_highlight: "",
          link_instagram: "",
          link_youtube: "",
          link_facebook: "",
        };
        for (const row of data) {
          if (row.key) next[String(row.key)] = String(row.value || "");
        }
        setValues(next);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadData();
    });
    return () => cancelAnimationFrame(id);
  }, [loadData]);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const rows = SOCIAL_FIELDS.map((f) => ({
        key: f.key,
        value: (values[f.key] || "").trim(),
        updated_at: now,
      }));
      const { error } = await supabase
        .from("pengaturan")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      showToast("Pengaturan Tautan & Sosmed berhasil disimpan.", "success");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan tautan.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const embedUrl = (values.video_highlight || "").trim();
  const isValidEmbed = embedUrl.startsWith("https://www.youtube.com/embed/");

  return (
    <AdminShell title="Tautan & Sosmed">
      <div className="mx-auto max-w-5xl space-y-5">
        <section className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <Link
            href="/"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            Pengaturan Profil
          </h1>
        </section>

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <h2 className="text-xs font-extrabold tracking-wider text-slate-600 uppercase dark:text-slate-300">
              TAUTAN PROFIL
            </h2>
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Memuat pengaturan tautan &amp; media sosial...
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              {SOCIAL_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="mb-1.5 block font-bold text-slate-700 dark:text-slate-200">
                    {field.label}{" "}
                    {field.required && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="text"
                    required={field.required}
                    value={values[field.key] || ""}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              ))}

              {isValidEmbed && (
                <div className="pt-2">
                  <p className="mb-2 text-[11px] font-bold text-slate-500 uppercase">
                    Pratinjau Video Highlight
                  </p>
                  <div className="aspect-video max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-slate-700">
                    <iframe
                      src={embedUrl}
                      title="Pratinjau Video Highlight"
                      className="h-full w-full"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Menyimpan..." : "Simpan Pengaturan"}</span>
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
