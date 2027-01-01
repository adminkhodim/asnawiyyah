"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Image as ImageIcon,
  Layers,
  Lock,
  MessageCircle,
  MessageSquareText,
  Shield,
  Sun,
  Users,
  Volume2,
} from "lucide-react";
import { AuthModals, AuthModalType, PwaSession } from "@/components/AuthModals";
import { LoggedInProfileSection } from "@/components/LoggedInProfileSection";

interface MiniTime {
  label: string;
  time: string;
}

const DEFAULT_MINI_TIMES: MiniTime[] = [
  { label: "Subuh", time: "04:02" },
  { label: "Dzuhur", time: "11:43" },
  { label: "Ashar", time: "15:10" },
  { label: "Maghrib", time: "17:58" },
  { label: "Isya", time: "19:15" },
];

const SOSMED_ITEMS = [
  { label: "Instagram", href: "https://www.instagram.com/asnawiyyah.or.id", short: "IG" },
  { label: "YouTube", href: "https://www.youtube.com/@pptqasnawiyyah", short: "YT" },
  { label: "Facebook", href: "https://www.facebook.com/pptqasnawiyyah", short: "FB" },
  { label: "TikTok", href: "https://www.tiktok.com/@pptqasnawiyyah", short: "TT" },
] as const;

export default function PengaturanPage() {
  const [session, setSession] = useState<PwaSession | null>(null);
  const [activeModal, setActiveModal] = useState<AuthModalType>(null);
  const [portalOpen, setPortalOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [azanEnabled, setAzanEnabled] = useState(true);
  const [location, setLocation] = useState("Kab. Demak (PPTQ Asnawiyyah)");
  const [azanRegular, setAzanRegular] = useState("Makkah Al-Mukarramah");
  const [azanSubuh, setAzanSubuh] = useState("Subuh Abu Hazim (Tatswib Subuh)");
  const [times, setTimes] = useState<MiniTime[]>(DEFAULT_MINI_TIMES);
  const [azanMsg, setAzanMsg] = useState("");
  const [shareMsg, setShareMsg] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("asnawiyyah_pwa_theme");
      const isDark =
        saved === "dark" ||
        document.documentElement.classList.contains("dark");
      setDarkMode(isDark);
      document.documentElement.classList.toggle("dark", isDark);
      const savedSession = localStorage.getItem("asnawiyyah_pwa_session");
      if (savedSession) {
        setSession(JSON.parse(savedSession));
      }
    } catch {
      // Ignore
    }

    let mounted = true;
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, "0");
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const yyyy = today.getFullYear();

    fetch(
      `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=-6.8944&longitude=110.6383&method=20`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const t = json?.data?.timings;
        if (!mounted || !t) return;
        const clean = (v: string, f: string) =>
          String(v || "").split(" ")[0] || f;
        setTimes([
          { label: "Subuh", time: clean(t.Fajr, "04:02") },
          { label: "Dzuhur", time: clean(t.Dhuhr, "11:43") },
          { label: "Ashar", time: clean(t.Asr, "15:10") },
          { label: "Maghrib", time: clean(t.Maghrib, "17:58") },
          { label: "Isya", time: clean(t.Isha, "19:15") },
        ]);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  function toggleDarkMode() {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("asnawiyyah_pwa_theme", next ? "dark" : "light");
      } catch {
        // Ignore
      }
      return next;
    });
  }

  async function handleShareGuide() {
    if (typeof window === "undefined") return;
    const url = window.location.origin;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Panduan Aplikasi PPTQ Asnawiyyah",
          url,
        });
        return;
      } catch {
        // Fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg("Tautan aplikasi disalin.");
      setTimeout(() => setShareMsg(""), 2200);
      const savedSession = localStorage.getItem("asnawiyyah_pwa_session");
      if (savedSession) {
        setSession(JSON.parse(savedSession));
      }
    } catch {
      // Ignore
    }
  }

  function handleLoginSuccess(next: PwaSession) {
    setSession(next);
    setActiveModal(null);
    try {
      localStorage.setItem("asnawiyyah_pwa_session", JSON.stringify(next));
    } catch {
      // Ignore
    }
  }

  function handleLogout() {
    setSession(null);
    try {
      localStorage.removeItem("asnawiyyah_pwa_session");
    } catch {
      // Ignore
    }
  }

  return (
    <div className="space-y-3.5">
      <AuthModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onSuccess={handleLoginSuccess}
      />

      {session ? (
        <LoggedInProfileSection session={session} onLogout={handleLogout} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => setPortalOpen((o) => !o)}
            className="flex w-full items-center justify-between px-4 py-3 text-left"
          >
            <span className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-[#0f7a46]">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <Briefcase className="h-3.5 w-3.5 text-amber-500" />
              <span>Pintu Akses Resmi</span>
            </span>
            {portalOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {portalOpen && (
            <div className="space-y-2 border-t border-slate-100 p-3">
              <button
                type="button"
                onClick={() => setActiveModal("wali")}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2.5 text-left transition hover:border-emerald-200"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0f7a46]">
                  <Users className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-800">
                      Wali Santri
                    </span>
                    <span className="rounded-full bg-[#e6f6ee] px-1.5 py-0.5 text-[8px] font-extrabold text-[#0f7a46]">
                      Email OTP
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Pantau perkembangan anak
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("admin")}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2.5 text-left transition hover:border-blue-200"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Shield className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-800">
                      Pengelola / Admin
                    </span>
                    <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[8px] font-extrabold text-blue-700">
                      1-Klik / OTP
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Operasional &amp; CMS pesantren
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("pengasuh")}
                className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-[#fffdf2] px-3 py-2.5 text-left transition hover:border-amber-300"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Layers className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-800">
                      Khidmat Pengasuh
                    </span>
                    <span className="rounded-full bg-[#facc15] px-1.5 py-0.5 text-[8px] font-extrabold text-emerald-950">
                      1-KLIK
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Kiai &amp; Asatidz Pesantren
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-amber-500" />
              </button>
            </div>
          )}
        </div>
      )}

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Tampilan Aplikasi</span>
        </h2>
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
              <Sun className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-slate-800">
                Mode Tampilan
              </p>
              <p className="text-[10px] text-slate-500">
                {darkMode ? "Mode Gelap (Dark)" : "Mode Terang (Light)"}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            onClick={toggleDarkMode}
            className={`relative h-6 w-11 rounded-full transition ${
              darkMode ? "bg-[#0f7a46]" : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                darkMode ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Lokasi &amp; Jadwal Shalat</span>
        </h2>
        <div>
          <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Pilih Kota / Kab. Lokasi Anda
          </label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#0f7a46]"
          >
            <option>Kab. Demak (PPTQ Asnawiyyah)</option>
            <option>Kota Semarang</option>
            <option>Kab. Kudus</option>
            <option>Kab. Jepara</option>
            <option>Kab. Grobogan</option>
          </select>
        </div>
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {times.map((t, idx) => (
            <div
              key={t.label}
              className={`rounded-xl px-1 py-2 text-center ${
                idx === 0
                  ? "border border-emerald-200 bg-[#e6f6ee] text-[#0f5c35]"
                  : "border border-slate-100 bg-slate-50 text-slate-700"
              }`}
            >
              <p className="text-[9px] font-semibold text-slate-500">
                {t.label}
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-extrabold">
                {t.time}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Notifikasi</span>
        </h2>

        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Bell className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-slate-800">
                Pengingat Azan &amp; Shalat
              </p>
              <p className="text-[10px] text-slate-500">
                Bunyikan pengingat saat masuk waktu shalat
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={azanEnabled}
            onClick={() => setAzanEnabled((a) => !a)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              azanEnabled ? "bg-[#0f7a46]" : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                azanEnabled ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <div className="space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold text-slate-700">
                Lantunan Azan Reguler:
              </span>
              <span className="text-[9px] text-slate-400">
                Dzuhur, Ashar, Maghrib, Isya&apos;
              </span>
            </div>
            <select
              value={azanRegular}
              onChange={(e) => setAzanRegular(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0f7a46]"
            >
              <option>Makkah Al-Mukarramah</option>
              <option>Madinah Al-Munawwarah</option>
              <option>Mesir (Al-Azhar)</option>
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold text-slate-700">
                Khusus Waktu Subuh:
              </span>
              <span className="text-[9px] font-bold text-amber-600">
                Ada Tatswib Subuh
              </span>
            </div>
            <select
              value={azanSubuh}
              onChange={(e) => setAzanSubuh(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0f7a46]"
            >
              <option>Subuh Abu Hazim (Tatswib Subuh)</option>
              <option>Subuh Makkah Al-Mukarramah</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
          <span className="text-[10px] font-semibold text-amber-600">
            Mode: Suara &amp; Spanduk Aplikasi
          </span>
          <button
            type="button"
            onClick={() => {
              setAzanMsg(`Simulasi bunyi azan: ${azanRegular}`);
              setTimeout(() => setAzanMsg(""), 2500);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-[#0f5c35] shadow-xs hover:bg-emerald-50"
          >
            <Volume2 className="h-3 w-3" />
            <span>Tes Bunyi Azan</span>
          </button>
        </div>
        {azanMsg && (
          <p className="text-[10px] font-semibold text-[#0f7a46]">{azanMsg}</p>
        )}
      </section>

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Bantuan &amp; Saran</span>
        </h2>
        <a
          href="https://www.asnawiyyah.or.id/layanan"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 transition hover:border-purple-200"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <MessageSquareText className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-xs font-extrabold text-slate-800">
              Beri Masukan &amp; Saran
            </p>
            <p className="text-[10px] text-slate-500">
              Bantu kami meningkatkan kualitas layanan aplikasi
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </a>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Media Sosial Pesantren</span>
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {SOSMED_ITEMS.map(({ label, href, short }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center gap-1 rounded-xl border border-slate-100 bg-slate-50/50 py-3 text-center transition hover:border-emerald-200"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-slate-700 shadow-xs">
                {short}
              </span>
              <span className="text-[10px] font-semibold text-slate-600">
                {label}
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
          <span className="h-3 w-1 rounded-full bg-[#0f7a46]" />
          <span>Informasi Lembaga &amp; Privasi</span>
        </h2>
        <div className="divide-y divide-slate-100">
          <a
            href="https://www.asnawiyyah.or.id/profil"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between py-2.5 text-xs font-bold text-slate-700"
          >
            <span>Tentang PPTQ Asnawiyyah</span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </a>
          <a
            href="https://www.asnawiyyah.or.id/layanan"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between py-2.5 pb-1 text-xs font-bold text-slate-700"
          >
            <span>Kebijakan Privasi &amp; Keamanan Data</span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </a>
        </div>
      </section>

      <section className="rounded-2xl bg-gradient-to-br from-[#0a3f25] via-[#0f5c35] to-[#082d1b] p-4 text-white shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-emerald-950">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded-full bg-[#facc15] px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wider text-emerald-950">
              Edisi Resmi Wali Santri
            </span>
            <h3 className="mt-1 text-sm font-extrabold">
              Panduan Penggunaan Aplikasi
            </h3>
          </div>
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-emerald-50/90">
          Petunjuk langkah demi langkah lengkap disertai{" "}
          <strong className="font-bold text-white">gambar petunjuk</strong>: cara
          instal di Android &amp; iPhone, aktivasi NIS santri, verifikasi OTP,
          hingga memantau hafalan Al-Qur&apos;an dan presensi sholat.
        </p>
        <div className="mt-3.5 flex items-center gap-2">
          <a
            href="https://www.asnawiyyah.or.id/app/panduan"
            target="_blank"
            rel="noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#facc15] px-3 py-2 text-[11px] font-extrabold text-emerald-950 transition hover:bg-amber-300"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Buka Panduan Bergambar</span>
          </a>
          <button
            type="button"
            onClick={handleShareGuide}
            className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-white/20"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Bagikan</span>
          </button>
        </div>
        {shareMsg && (
          <p className="mt-2 text-center text-[10px] font-semibold text-amber-200">
            {shareMsg}
          </p>
        )}
      </section>
    </div>
  );
}
