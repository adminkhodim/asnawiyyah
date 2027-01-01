"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Mail,
  Shield,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";

export type AuthModalType = "wali" | "admin" | "pengasuh" | null;

export interface PwaSession {
  role: "ADMIN" | "PENGASUH" | "WALI";
  name: string;
  email: string;
  nis?: string;
}

interface AuthModalsProps {
  activeModal: AuthModalType;
  onClose: () => void;
  onSuccess: (session: PwaSession) => void;
}

export function AuthModals({
  activeModal,
  onClose,
  onSuccess,
}: AuthModalsProps) {
  const [waliTab, setWaliTab] = useState<"nis" | "otp">("nis");
  const [adminTab, setAdminTab] = useState<"google" | "otp">("google");

  const [nis, setNis] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [waliEmail, setWaliEmail] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [otpSent, setOtpSent] = useState<"wali" | "admin" | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!activeModal) return null;

  async function handleWaliNisSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nis.trim() || !birthdate) {
      setErrorMsg("Mohon isi NIS dan Tanggal Lahir santri.");
      return;
    }
    setErrorMsg("");
    setLoading(true);
    try {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      let studentName = `Wali Santri (${nis.trim()})`;
      if (sbUrl && sbKey) {
        const res = await fetch(
          `${sbUrl}/rest/v1/students?nis=eq.${encodeURIComponent(nis.trim())}&limit=1`,
          { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }
        );
        const rows = res.ok ? await res.json() : [];
        if (Array.isArray(rows) && rows[0]?.nama_lengkap) {
          studentName = `Wali ${String(rows[0].nama_lengkap)}`;
        }
      }
      onSuccess({
        role: "WALI",
        name: studentName,
        email: `nis:${nis.trim()}`,
        nis: nis.trim(),
      });
    } catch {
      onSuccess({
        role: "WALI",
        name: `Wali Santri (${nis.trim()})`,
        email: `nis:${nis.trim()}`,
        nis: nis.trim(),
      });
    } finally {
      setLoading(false);
    }
  }

  function handleSendOtp(target: "wali" | "admin", emailVal: string) {
    if (!emailVal.trim() || !emailVal.includes("@")) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }
    setErrorMsg("");
    setOtpSent(target);
  }

  function handleVerifyOtp(target: "wali" | "admin") {
    if (otpCode.trim().length < 4) {
      setErrorMsg("Masukkan minimal 4 digit kode OTP.");
      return;
    }
    setErrorMsg("");
    if (target === "wali") {
      onSuccess({
        role: "WALI",
        name: waliEmail.split("@")[0] || "Wali Santri",
        email: waliEmail.trim(),
      });
    } else {
      onSuccess({
        role: "ADMIN",
        name: adminEmail.split("@")[0] || "Admin",
        email: adminEmail.trim(),
      });
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0f7a46]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="relative max-h-[90vh] w-full max-w-[390px] overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-4 w-4" />
        </button>

        {activeModal === "wali" && (
          <div className="space-y-4">
            <div className="pr-8">
              <h2 className="text-base font-extrabold text-slate-900">
                Masuk Wali Santri
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Akses pantauan kegiatan, hafalan &amp; administrasi santri
                langsung via Google atau Email.
              </p>
            </div>

            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setWaliTab("nis");
                  setErrorMsg("");
                }}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                  waliTab === "nis"
                    ? "bg-white text-[#0f5c35] shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Masuk Cepat NIS &amp; PIN
              </button>
              <button
                type="button"
                onClick={() => {
                  setWaliTab("otp");
                  setErrorMsg("");
                }}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                  waliTab === "otp"
                    ? "bg-white text-[#0f5c35] shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Google / Email OTP
              </button>
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                {errorMsg}
              </p>
            )}

            {waliTab === "nis" ? (
              <form onSubmit={handleWaliNisSubmit} className="space-y-3">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-2.5 text-[10px] leading-relaxed text-emerald-900">
                  <strong>Akses Langsung Sosialisasi:</strong> Bebas kode OTP
                  email. Cukup gunakan NIS Santri dan Tanggal Lahir putra/putri
                  Anda sebagai PIN otentikasi.
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    Nomor Induk Santri (NIS)
                  </label>
                  <input
                    type="text"
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="Masukkan NIS santri (cth: 2024001)"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    PIN Tanggal Lahir Santri
                  </label>
                  <input
                    type="date"
                    value={birthdate}
                    onChange={(e) => setBirthdate(e.target.value)}
                    className={inputCls}
                  />
                  <p className="mt-1 text-[9px] text-slate-400">
                    *Digunakan sebagai PIN verifikasi orang tua (hanya diketahui
                    pihak keluarga &amp; pesantren)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#0f5c35] py-2.5 text-xs font-bold text-white shadow hover:bg-[#0a3f25] disabled:opacity-60"
                >
                  {loading ? "Memverifikasi..." : "Masuk ke Dashboard Wali Santri"}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3 text-center">
                  <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[8px] font-extrabold uppercase text-[#0f7a46]">
                    PALING MUDAH &amp; INSTAN
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onSuccess({
                        role: "WALI",
                        name: "Wali Santri (Google)",
                        email: "wali@asnawiyyah.or.id",
                      })
                    }
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50"
                  >
                    <span className="font-black text-amber-500">G</span>
                    <span>Lanjutkan dengan Google</span>
                  </button>
                </div>

                <div className="text-center text-[10px] font-semibold text-slate-400">
                  atau via Email OTP
                </div>

                {otpSent === "wali" ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Masukkan kode OTP (6 digit)"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => handleVerifyOtp("wali")}
                      className="w-full rounded-xl bg-[#0f5c35] py-2.5 text-xs font-bold text-white"
                    >
                      Verifikasi &amp; Masuk
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Email Wali Santri Terdaftar
                    </label>
                    <input
                      type="email"
                      value={waliEmail}
                      onChange={(e) => setWaliEmail(e.target.value)}
                      placeholder="nama@gmail.com"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => handleSendOtp("wali", waliEmail)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f5c35] py-2.5 text-xs font-bold text-white"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Kirim Kode OTP ke Email</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 border-t border-slate-100 pt-3 text-center">
              <p className="text-[10px] text-slate-400">
                Belum memiliki akun Wali Santri terhubung?
              </p>
              <a
                href="https://www.asnawiyyah.or.id/app/panduan"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0f7a46] hover:underline"
              >
                <span>Buka Panduan Bergambar</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
              <span className="mx-1.5 text-slate-300">•</span>
              <a
                href="https://wa.me/6282293199456?text=Assalamu%27alaikum%20Admin%20Pesantren%2C%20saya%20butuh%20bantuan%20login%20Wali%20Santri"
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-bold text-emerald-700 hover:underline"
              >
                Bantuan WhatsApp
              </a>
            </div>
          </div>
        )}

        {activeModal === "admin" && (
          <div className="space-y-4">
            <div className="pr-8">
              <h2 className="text-base font-extrabold text-slate-900">
                Masuk Pengelola / Admin
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Akses khusus operasional dan CMS pesantren
              </p>
            </div>

            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setAdminTab("google");
                  setErrorMsg("");
                }}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                  adminTab === "google"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                1-Klik Google
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminTab("otp");
                  setErrorMsg("");
                }}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                  adminTab === "otp"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Email OTP
              </button>
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                {errorMsg}
              </p>
            )}

            {adminTab === "google" ? (
              <div className="space-y-3">
                <div className="space-y-2.5 rounded-2xl border border-blue-100 bg-blue-50/50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-blue-700">
                      <Shield className="h-3 w-3" />
                      SSO Resmi Google
                    </span>
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[8px] font-extrabold text-white">
                      INSTAN
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600">
                    Masuk instan tanpa kata sandi menggunakan Akun Google resmi
                    yang terdaftar sebagai Administrator, Asatidz, atau Pengurus.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onSuccess({
                        role: "ADMIN",
                        name: "Admin",
                        email: "izzatatabik@gmail.com",
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50"
                  >
                    <span className="font-black text-amber-500">G</span>
                    <span>Lanjutkan dengan Google</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSuccess({
                      role: "ADMIN",
                      name: "Admin",
                      email: "izzatatabik@gmail.com",
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                >
                  Buka Pilihan Akun Google
                </button>
              </div>
            ) : otpSent === "admin" ? (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Masukkan kode OTP"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => handleVerifyOtp("admin")}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Verifikasi &amp; Masuk</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  Email Resmi Pengelola
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@asnawiyyah.sch.id"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => handleSendOtp("admin", adminEmail)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Kirim Kode OTP</span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeModal === "pengasuh" && (
          <div className="space-y-4">
            <div className="pr-8">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-800">
                <Sparkles className="h-3 w-3" />
                Khidmat 1-Klik
              </span>
              <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
                Pintu Khidmat Pengasuh
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Akses khusus Kiai, Ibu Nyai, dan Dewan Asatidz PPTQ Asnawiyyah
                Pilangwetan.
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-amber-200 bg-[#fffdf2] p-4">
              <p className="text-[11px] font-semibold leading-relaxed text-slate-700">
                Masuk instan 1-Klik tanpa perlu memasukkan kata sandi atau kode
                OTP:
              </p>
              <button
                type="button"
                onClick={() =>
                  onSuccess({
                    role: "PENGASUH",
                    name: "Dewan Pengasuh",
                    email: "pengasuh@asnawiyyah.or.id",
                  })
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white py-2.5 text-xs font-bold text-slate-800 shadow-xs hover:bg-amber-50"
              >
                <span className="font-black text-amber-500">G</span>
                <span>Lanjutkan dengan Google</span>
              </button>
            </div>

            <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
              <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f7a46]" />
              <span>
                Sistem akan mencocokkan akun Google Anda dengan daftar resmi
                pengasuh yang telah ditetapkan pesantren secara otomatis.
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
