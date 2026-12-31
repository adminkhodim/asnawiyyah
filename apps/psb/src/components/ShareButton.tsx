"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { PSB_CONFIG } from "@/lib/psb-config";

const SHARE_TITLE = `PSB ${PSB_CONFIG.academicYear} — PPTQ Asnawiyyah Pilangwetan`;
const SHARE_TEXT = `Assalamu'alaikum, Penerimaan Santri Baru (PSB) TA ${PSB_CONFIG.academicYear} PPTQ Asnawiyyah Pilangwetan telah dibuka mulai ${PSB_CONFIG.waveStartLabel} sampai kuota penuh. Info lengkap:`;
const SHARE_URL = PSB_CONFIG.siteUrl;

export function ShareButton({
  variant = "glass",
}: {
  variant?: "glass" | "subtle";
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function handleTriggerClick() {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      window.matchMedia("(max-width: 767px)").matches
    ) {
      try {
        await navigator.share({
          title: SHARE_TITLE,
          text: SHARE_TEXT,
          url: SHARE_URL,
        });
        return;
      } catch {
        // Fallback to popover menu if user cancels or share fails
      }
    }
    setOpen((v) => !v);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement("input");
      input.value = SHARE_URL;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${SHARE_TEXT} ${SHARE_URL}`
  )}`;
  const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    SHARE_URL
  )}`;

  const buttonClasses =
    variant === "glass"
      ? "inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/10 px-4 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
      : "inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/5 px-3 py-2 text-sm font-semibold text-emerald-50 transition hover:bg-white/15 hover:text-white";

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => void handleTriggerClick()}
        aria-label="Bagikan halaman PSB"
        className={buttonClasses}
      >
        <Share2 className="h-3.5 w-3.5" />
        <span>Bagikan</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 text-left text-slate-800 shadow-xl">
          <p className="px-2.5 pt-1 pb-2 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
            Bagikan Halaman
          </p>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4 text-slate-400" />
            )}
            <span>{copied ? "Link Berhasil Disalin!" : "Salin Link"}</span>
          </button>

          <a
            href={waShareUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            <span>Bagikan ke WhatsApp</span>
          </a>

          <a
            href={fbShareUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-sky-800"
          >
            <Share2 className="h-4 w-4 text-sky-600" />
            <span>Bagikan ke Facebook</span>
          </a>
        </div>
      )}
    </div>
  );
}
