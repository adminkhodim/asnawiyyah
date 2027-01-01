"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  Shield,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { requestAdminOtp } from "@/lib/api";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              width?: number;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "967127815898-6padn433letamnjfuacb5eg8pnv728p4.apps.googleusercontent.com";

type LoginTab = "google" | "otp";
type OtpStep = "email" | "verify";

export default function LoginPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    isLoading: authLoading,
    loginWithOtp,
    loginWithGoogle,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<LoginTab>("google");
  const [otpStep, setOtpStep] = useState<OtpStep>("email");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [gsiReady, setGsiReady] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const gsiInitializedRef = useRef(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/");
    }
  }, [authLoading, isAuthenticated, router]);

  // Countdown timer untuk kirim ulang OTP
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Render tombol Google Sign-In resmi saat tab Google aktif & GSI script siap
  useEffect(() => {
    if (activeTab !== "google" || !gsiReady || !window.google?.accounts?.id) {
      return;
    }

    if (!gsiInitializedRef.current) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          const credential = response.credential;
          if (!credential) return;

          setError(null);
          setInfoMsg("Memverifikasi akun Google...");
          setSubmitting(true);
          try {
            await loginWithGoogle(credential);
          } catch (err) {
            setInfoMsg(null);
            setError(
              err instanceof Error
                ? err.message
                : "Gagal masuk menggunakan Akun Google."
            );
          } finally {
            setSubmitting(false);
          }
        },
      });
      gsiInitializedRef.current = true;
    }

    if (googleBtnRef.current) {
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: 310,
      });
    }
  }, [activeTab, gsiReady, loginWithGoogle]);

  function handleGooglePrompt() {
    setError(null);
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      setError("Layanan Google Sign-In sedang dimuat. Silakan coba sesaat lagi.");
    }
  }

  async function handleRequestOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const normalized = email.trim();
    if (!normalized || !normalized.includes("@")) {
      setError("Masukkan alamat email resmi pengelola yang valid.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestAdminOtp(normalized);
      setOtpStep("verify");
      setCooldown(res.cooldownSeconds);
      setInfoMsg(res.message);
      setOtpCode("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengirimkan kode OTP."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const cleanedOtp = otpCode.trim();
    if (cleanedOtp.length !== 6) {
      setError("Kode OTP harus terdiri dari 6 digit angka.");
      return;
    }

    setSubmitting(true);
    try {
      await loginWithOtp(email.trim(), cleanedOtp);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Kode OTP tidak valid atau sudah kedaluwarsa."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setGsiReady(true)}
      />

      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-100 px-4 py-8 dark:bg-[#0b131e]">
        {/* Latar Belakang Preview Dashboard (Blurred) sesuai desain portal sebelumnya */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex select-none opacity-85 blur-md"
        >
          <div className="hidden w-64 shrink-0 bg-gradient-to-b from-emerald-800 to-emerald-950 p-5 lg:block">
            <div className="mb-8 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-white/90" />
              <div className="space-y-1.5">
                <div className="h-3 w-28 rounded bg-white/40" />
                <div className="h-2 w-20 rounded bg-white/25" />
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-9 w-full rounded-xl bg-white/90" />
              <div className="h-8 w-4/5 rounded-xl bg-white/15" />
              <div className="h-8 w-3/4 rounded-xl bg-white/15" />
              <div className="h-8 w-4/5 rounded-xl bg-white/15" />
            </div>
          </div>

          <div className="flex-1 p-6">
            <div className="mb-6 flex items-center justify-between rounded-2xl bg-white/80 p-4 dark:bg-slate-900/80">
              <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="flex gap-2">
                <div className="h-8 w-24 rounded-xl bg-emerald-100" />
                <div className="h-8 w-8 rounded-full bg-emerald-600" />
              </div>
            </div>
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="h-28 rounded-2xl bg-emerald-600/85" />
              <div className="h-28 rounded-2xl bg-blue-600/80" />
              <div className="h-28 rounded-2xl bg-pink-600/80" />
              <div className="h-28 rounded-2xl bg-amber-500/85" />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="col-span-2 h-64 rounded-2xl bg-white/85 dark:bg-slate-900/80" />
              <div className="h-64 rounded-2xl bg-white/85 dark:bg-slate-900/80" />
            </div>
          </div>
        </div>

        {/* Backdrop Overlay */}
        <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px]" />

        {/* Centered Modal Card */}
        <div className="relative z-10 w-full max-w-[420px] rounded-[28px] border border-slate-200/80 bg-white p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          {/* Tombol Reset / Tutup di sudut kanan atas */}
          <button
            type="button"
            onClick={() => {
              setError(null);
              setInfoMsg(null);
              setOtpStep("email");
            }}
            aria-label="Reset form login"
            className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header Shield + Judul */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 shadow-xs dark:bg-blue-950/60 dark:text-blue-400">
              <Shield className="h-7 w-7 fill-blue-600/15" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Masuk Pengelola / Admin
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Akses khusus operasional dan CMS pesantren
            </p>
          </div>

          {/* 2-Tab Pill Switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab("google");
                setError(null);
                setInfoMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                activeTab === "google"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Zap className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>1-Klik Google</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("otp");
                setError(null);
                setInfoMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                activeTab === "otp"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Mail className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Email OTP</span>
            </button>
          </div>

          {/* Alert Error / Info */}
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && !error && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* TAB 1: 1-KLIK GOOGLE */}
          {activeTab === "google" && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold tracking-wider text-slate-800 uppercase dark:text-slate-200">
                    SSO RESMI GOOGLE
                  </span>
                  <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                    INSTAN
                  </span>
                </div>
                <p className="mb-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Masuk instan tanpa kata sandi menggunakan Akun Google resmi
                  yang terdaftar sebagai{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    Administrator, Asatidz, atau Pengurus.
                  </strong>
                </p>

                {/* Container Tombol Google Resmi */}
                <div className="flex min-h-[44px] items-center justify-center">
                  <div ref={googleBtnRef} />
                </div>
              </div>

              <button
                type="button"
                onClick={handleGooglePrompt}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Buka Pilihan Akun Google</span>
              </button>
            </div>
          )}

          {/* TAB 2: EMAIL OTP */}
          {activeTab === "otp" && otpStep === "email" && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-auth-email"
                  className="mb-1.5 block text-[11px] font-extrabold tracking-wider text-slate-500 uppercase dark:text-slate-400"
                >
                  EMAIL RESMI PENGELOLA
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@asnawiyyah.sch.id"
                    className="w-full rounded-2xl border-2 border-slate-200 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Mengirim OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Kirim Kode OTP</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {activeTab === "otp" && otpStep === "verify" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/60">
                <span className="truncate font-semibold text-slate-600 dark:text-slate-300">
                  {email}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep("email");
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 font-bold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Ubah
                </button>
              </div>

              <div>
                <label
                  htmlFor="admin-auth-otp"
                  className="mb-1.5 block text-[11px] font-extrabold tracking-wider text-slate-500 uppercase dark:text-slate-400"
                >
                  KODE OTP (6 DIGIT)
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="••••••"
                    className="w-full rounded-2xl border-2 border-slate-200 bg-white py-3 pr-4 pl-10 text-center text-base font-extrabold tracking-[0.4em] text-slate-900 transition outline-none placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Verifikasi & Masuk</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="text-center">
                {cooldown > 0 ? (
                  <p className="text-xs text-slate-400">
                    Kirim ulang kode dalam{" "}
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      {cooldown} detik
                    </span>
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={async () => {
                      setError(null);
                      setSubmitting(true);
                      try {
                        const res = await requestAdminOtp(email.trim());
                        setCooldown(res.cooldownSeconds);
                        setInfoMsg("Kode OTP baru telah dikirim.");
                      } catch (err) {
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Gagal mengirim ulang OTP."
                        );
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Kirim Ulang Kode OTP
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
