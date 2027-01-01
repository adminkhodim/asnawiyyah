"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Download,
  ExternalLink,
  Globe,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
  ClipboardList,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PORTAL_LINKS = [
  {
    label: "Web Publik",
    desc: "www.asnawiyyah.or.id",
    href: "https://www.asnawiyyah.or.id",
    icon: Globe,
  },
  {
    label: "Portal PSB 2027/2028",
    desc: "psb.asnawiyyah.or.id",
    href: "https://psb.asnawiyyah.or.id",
    icon: ClipboardList,
  },
  {
    label: "Portal Admin & Asatidz",
    desc: "admin.asnawiyyah.or.id",
    href: "https://admin.asnawiyyah.or.id",
    icon: ShieldCheck,
  },
] as const;

export default function PengaturanPage() {
  const [online, setOnline] = useState(true);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState<string>("");
  const [cacheMessage, setCacheMessage] = useState<string>("");
  const [notifStatus, setNotifStatus] = useState<string>("default");

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("Notification" in window) {
      setNotifStatus(Notification.permission);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  async function handleInstall() {
    if (!installPrompt) {
      setInstallMessage(
        "Untuk memasang: di Android Chrome pilih menu (⋮) → Tambahkan ke layar utama; di iPhone Safari pilih Bagikan → Tambah ke Layar Utama."
      );
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallMessage(
      choice.outcome === "accepted"
        ? "Aplikasi sedang dipasang ke layar utama."
        : "Instalasi dibatalkan."
    );
    setInstallPrompt(null);
  }

  async function handleRequestNotif() {
    if (!("Notification" in window)) {
      setNotifStatus("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setNotifStatus(result);
  }

  async function handleClearCache() {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }
      setCacheMessage("Cache offline berhasil dibersihkan.");
    } catch {
      setCacheMessage("Gagal membersihkan cache offline.");
    }
    setTimeout(() => setCacheMessage(""), 3000);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800 p-4 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <img
            src="/assets/img/logo-asnawiyyah.jpg"
            alt="Logo PPTQ Asnawiyyah"
            className="h-12 w-12 rounded-2xl border border-white/30 object-cover"
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-extrabold tracking-tight">
              PPTQ Asnawiyyah
            </h1>
            <p className="text-[11px] text-emerald-100">
              Aplikasi Mobile Santri &amp; Wali (PWA)
            </p>
            <div className="mt-1 flex items-center gap-2 text-[10px] font-bold">
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-amber-200">
                v3.0.0-next
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5">
                {online ? (
                  <>
                    <Wifi className="h-3 w-3 text-emerald-300" />
                    Online
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3 text-amber-300" />
                    Offline
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      <section className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Smartphone className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  Pasang Aplikasi (PWA)
                </p>
                <p className="text-[11px] text-slate-500">
                  Akses lebih cepat dari layar utama HP
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Pasang</span>
            </button>
          </div>
          {installMessage && (
            <p className="mt-2.5 rounded-xl bg-emerald-50 p-2.5 text-[11px] leading-relaxed text-emerald-800">
              {installMessage}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Bell className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Notifikasi Perangkat
              </p>
              <p className="text-[11px] text-slate-500">
                Status:{" "}
                <strong className="text-slate-700">
                  {notifStatus === "granted"
                    ? "Diizinkan"
                    : notifStatus === "denied"
                      ? "Ditolak"
                      : notifStatus === "unsupported"
                        ? "Tidak didukung"
                        : "Belum aktif"}
                </strong>
              </p>
            </div>
          </div>
          {notifStatus !== "granted" && notifStatus !== "unsupported" && (
            <button
              type="button"
              onClick={handleRequestNotif}
              className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              Aktifkan
            </button>
          )}
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <RefreshCw className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  Cache Offline
                </p>
                <p className="text-[11px] text-slate-500">
                  Muat ulang aset &amp; data bacaan terbaru
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearCache}
              className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              Bersihkan
            </button>
          </div>
          {cacheMessage && (
            <p className="mt-2.5 rounded-xl bg-sky-50 p-2.5 text-[11px] text-sky-800">
              {cacheMessage}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          Ekosistem Portal Asnawiyyah
        </h2>
        <div className="divide-y divide-slate-100">
          {PORTAL_LINKS.map(({ label, desc, href, icon: Icon }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-0"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-slate-900">{label}</p>
                <p className="text-[11px] text-slate-500">{desc}</p>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
            </a>
          ))}
        </div>
      </section>

      <p className="px-1 text-center text-[10px] leading-relaxed text-slate-400">
        Login Santri/Wali &amp; pengajuan/approval izin akan dihubungkan pada
        tahap integrasi autentikasi berikutnya.
      </p>
    </div>
  );
}
