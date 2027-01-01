"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Handshake,
  HeartHandshake,
  IdCard,
  Landmark,
  School,
} from "lucide-react";

interface AlumniItem {
  id: string;
  nama: string;
  angkatan: string;
  badge: string;
  testimoni: string;
  foto: string;
}

const STUDI_LANJUTAN = [
  { label: "Universitas Al-Azhar (Mesir)", Icon: Landmark },
  { label: "UIN Walisongo Semarang", Icon: School },
  { label: "UIN Sunan Kalijaga Yogyakarta", Icon: School },
  { label: "Universitas Diponegoro (UNDIP)", Icon: Building2 },
  { label: "Pesantren Salafiyyah / Tahfidz Lanjutan", Icon: BookOpen },
] as const;

const AGENDA_HASANAH = [
  {
    title: "Silaturahmi Akbar & Reuni",
    desc: "Agenda temu alumni antar-angkatan yang diselenggarakan setiap tahun.",
    Icon: Handshake,
  },
  {
    title: "Kajian Sanad & Halaqah",
    desc: "Forum pendalaman kitab dan muraja'ah hafalan berkala bagi seluruh alumni.",
    Icon: BookOpen,
  },
  {
    title: "Khidmat & Beasiswa Santri",
    desc: "Program kepedulian sosial alumni dan bantuan pendidikan bagi santri berprestasi.",
    Icon: HeartHandshake,
  },
] as const;

const THEMES = [
  { avatar: "bg-emerald-600 border-emerald-200", text: "text-[#0f7a46]", badge: "bg-emerald-100 text-emerald-800" },
  { avatar: "bg-amber-500 border-amber-200", text: "text-amber-700", badge: "bg-amber-100 text-amber-800" },
  { avatar: "bg-blue-600 border-blue-200", text: "text-blue-700", badge: "bg-blue-100 text-blue-800" },
  { avatar: "bg-purple-600 border-purple-200", text: "text-purple-700", badge: "bg-purple-100 text-purple-800" },
] as const;

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function AlumniPage() {
  const [items, setItems] = useState<AlumniItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!sbUrl || !sbKey) {
      setLoading(false);
      return;
    }

    fetch(
      `${sbUrl}/rest/v1/alumni?izin_publikasi=eq.Ya&order=id.desc&select=*`,
      { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!mounted) return;
        if (Array.isArray(list)) {
          setItems(
            list.map((r: Record<string, unknown>, idx: number) => ({
              id: String(r.id || `al-${idx}`),
              nama: String(r.nama_lengkap || r.nama || "Alumni"),
              angkatan: String(r.tahun_lulus || r.tahun_masuk || "-"),
              badge: String(
                r.instansi_perusahaan || r.kesibukan || r.kabupaten || "Alumni"
              ).trim(),
              testimoni: String(r.kesan_pesan || "").trim(),
              foto: String(r.foto || r.foto_url || "").trim(),
            }))
          );
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
        <Link
          href="/"
          aria-label="Kembali"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="min-w-0 leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f7a46]">
            Himpunan Alumni Pesantren
          </p>
          <h1 className="text-[15px] font-bold text-slate-800">
            Jaringan &amp; Kiprah Alumni (HASANAH)
          </h1>
        </div>
      </div>

      <section className="space-y-1.5 rounded-3xl bg-gradient-to-r from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] p-5 text-white shadow-md">
        <span className="inline-block rounded-full bg-amber-500 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-950 shadow">
          HASANAH
        </span>
        <h2 className="text-lg font-bold leading-snug">
          Himpunan Alumni PPTQ Asnawiyyah
        </h2>
        <p className="text-xs font-semibold italic text-amber-300">
          &ldquo;Sambung Sanad, Rekat Silaturahmi, dan Berkhidmat untuk Ummat&rdquo;
        </p>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Kiprah &amp; Testimoni Alumni</span>
        </h3>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5 text-center text-xs text-slate-500">
            Belum ada testimoni alumni yang ditampilkan.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => {
              const t = THEMES[idx % THEMES.length];
              const hasImg = Boolean(item.foto && !broken[item.id]);
              return (
                <article
                  key={item.id}
                  className="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 text-xs font-extrabold text-white ${t.avatar}`}
                    >
                      {hasImg ? (
                        <img
                          src={item.foto}
                          alt={item.nama}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBroken((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(item.nama)
                      )}
                    </div>
                    <div className="min-w-0 leading-tight">
                      <h4 className="truncate text-xs font-bold text-slate-800">
                        {item.nama}
                      </h4>
                      <p className={`mt-0.5 text-[10px] font-semibold ${t.text}`}>
                        Alumni Angkatan {item.angkatan}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-block max-w-full truncate rounded-md px-2.5 py-0.5 text-[9px] font-extrabold ${t.badge}`}
                  >
                    {item.badge}
                  </span>
                  {item.testimoni && (
                    <p className="line-clamp-4 text-[11px] italic leading-relaxed text-slate-600">
                      &ldquo;{item.testimoni}&rdquo;
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-2.5">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
          <span className="h-4 w-1.5 rounded-full bg-[#0f7a46]" />
          <span>Sebaran Studi Lanjutan Alumni</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {STUDI_LANJUTAN.map(({ label, Icon }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700"
            >
              <Icon className="h-3.5 w-3.5 text-[#0f7a46]" />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50 p-4">
        <h3 className="text-center text-xs font-extrabold text-slate-800">
          Agenda &amp; Kegiatan Forum HASANAH
        </h3>
        <div className="space-y-2.5">
          {AGENDA_HASANAH.map(({ title, desc, Icon }) => (
            <div
              key={title}
              className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-3.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e6f6ee] text-[#0f7a46]">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <h4 className="text-xs font-extrabold text-slate-800">{title}</h4>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2.5 rounded-3xl bg-gradient-to-r from-[#0a3f25] to-[#0f7a46] p-5 text-center text-white shadow-md">
        <h3 className="text-sm font-extrabold">
          Apakah Anda Alumni PPTQ Asnawiyyah?
        </h3>
        <p className="text-[11px] text-emerald-100">
          Mari perbarui data alumni Anda dan tetap terhubung dengan jaringan
          silaturahmi HASANAH.
        </p>
        <Link
          href="/alumni/form"
          className="mt-1 inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-2.5 text-xs font-extrabold text-emerald-950 shadow transition hover:bg-amber-400"
        >
          <IdCard className="h-4 w-4" />
          <span>Update Data Alumni (Form)</span>
        </Link>
      </section>
    </div>
  );
}
