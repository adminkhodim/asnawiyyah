"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  LogOut,
  Menu,
  Moon,
  Search,
  Smartphone,
  Sun,
  X,
} from "lucide-react";
import { ADMIN_NAV_GROUPS, type NavItem } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabase";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AdminShell({ title, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, canAccessRoute, isLoading, isAuthenticated, logout } = useAuth();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    kesantrian: true,
    akademik: true,
    kepegawaian: true,
    layanan: true,
    publikasi: true,
    sistem: true,
  });

  // Restore saved sidebar group preferences & auto-expand group of active route
  useEffect(() => {
    const activeGroup = ADMIN_NAV_GROUPS.find((g) =>
      g.items.some((item) => item.href === pathname)
    );
    const id = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem("asnawiyyah_admin_open_groups");
        const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : null;
        setOpenGroups((prev) => {
          const next = parsed ? { ...prev, ...parsed } : { ...prev };
          if (activeGroup) next[activeGroup.id] = true;
          return next;
        });
      } catch {
        if (activeGroup) {
          setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
        }
      }
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const saved = localStorage.getItem("asnawiyyah_admin_theme");
    const isDark = saved === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    const id = requestAnimationFrame(() => setDarkMode(isDark));
    return () => cancelAnimationFrame(id);
  }, []);

  // Shortcut Alt+F untuk fokus ke pencarian menu & modul
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setUserMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    async function loadNotifCount() {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      try {
        const { count } = await supabase
          .from("notifikasi")
          .select("*", { count: "exact", head: true })
          .eq("status", "aktif");
        if (active && typeof count === "number") {
          setNotifCount(count);
        }
      } catch {
        // ignore notif badge fetch error
      }
    }
    void loadNotifCount();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const visibleNavGroups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => canAccessRoute(item.href)),
      })).filter((group) => group.items.length > 0),
    [canAccessRoute]
  );

  const allNavItems = useMemo<NavItem[]>(
    () => visibleNavGroups.flatMap((g) => g.items),
    [visibleNavGroups]
  );

  const isRouteAllowed =
    pathname === "/" ||
    pathname === "/login" ||
    canAccessRoute(pathname);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 6);
    return allNavItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [allNavItems, searchQuery]);

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("asnawiyyah_admin_theme", next ? "dark" : "light");
  }

  function toggleGroup(id: string) {
    setOpenGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(
          "asnawiyyah_admin_open_groups",
          JSON.stringify(next)
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-[#0b131e]">
        <div className="h-12 w-12 overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/img/logo-asnawiyyah.jpg"
            alt="PPTQ Asnawiyyah"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-emerald-600 border-t-transparent" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Memeriksa sesi administrator...
        </p>
      </div>
    );
  }

  const initials = (user?.name || user?.email || "AD")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#047857] via-[#065f46] to-[#064e3b] text-white">
      {/* Header Lembaga */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 p-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-md ring-2 ring-white/25">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/img/logo-asnawiyyah.jpg"
              alt="Logo PPTQ Asnawiyyah"
              className="h-full w-full object-contain"
            />
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <h2 className="truncate text-xs font-black tracking-wide uppercase">
                PPTQ ASNAWIYYAH
              </h2>
              <span className="mt-1 inline-block rounded border border-white/25 bg-white/15 px-1.5 py-0.5 text-[8.5px] font-bold tracking-wider uppercase">
                PORTAL ADMINISTRASI
              </span>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Menu Navigasi (jarak seragam antar kategori & antar menu ala portal lama) */}
      <nav className="no-scrollbar flex-1 space-y-1 overflow-y-auto py-3 pl-2.5 pr-0">
        {visibleNavGroups.map((group, groupIdx) => {
          const isOpen = openGroups[group.id] ?? true;
          const GroupIcon = group.icon;

          return (
            <div
              key={group.id}
              className={
                groupIdx > 0 && (!sidebarCollapsed || isMobile)
                  ? "border-t border-white/10 pt-1"
                  : ""
              }
            >
              {(!sidebarCollapsed || isMobile) && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded-lg py-2.5 pr-3.5 pl-2 text-[10px] font-extrabold tracking-wider text-emerald-100/80 uppercase transition hover:bg-white/5 hover:text-white"
                >
                  <span className="flex items-center gap-2 truncate">
                    <GroupIcon className="h-3.5 w-3.5 shrink-0 text-emerald-200/85" />
                    <span>{group.label}</span>
                  </span>
                  <ChevronDown
                    className={`h-3 w-3 shrink-0 text-emerald-200/70 transition-transform duration-200 ${
                      isOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>
              )}

              {(isOpen || (sidebarCollapsed && !isMobile)) && (
                <ul className="space-y-0.5 pb-1.5">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          onClick={() => {
                            if (isMobile) setMobileMenuOpen(false);
                          }}
                          title={item.label}
                          className={`flex items-center gap-2.5 px-3 py-2 text-xs transition ${
                            isActive
                              ? "rounded-l-full bg-slate-50 font-bold text-emerald-800 shadow-2xs dark:bg-[#0b131e] dark:text-emerald-400"
                              : "mr-2.5 rounded-xl font-semibold text-emerald-50/90 hover:bg-white/10 hover:text-white"
                          } ${sidebarCollapsed && !isMobile ? "justify-center px-2" : ""}`}
                        >
                          <ItemIcon
                            className={`h-4 w-4 shrink-0 ${
                              isActive
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-emerald-100/85"
                            }`}
                          />
                          {(!sidebarCollapsed || isMobile) && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Sidebar (khodim.com) */}
      <div className="shrink-0 border-t border-white/10 px-4 py-3">
        <a
          href="https://khodim.com"
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center gap-2 text-[11px] font-medium text-emerald-100/75 transition hover:text-white ${
            sidebarCollapsed && !isMobile ? "justify-center" : ""
          }`}
        >
          {(!sidebarCollapsed || isMobile) && <span>khodim.com</span>}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-800 dark:bg-[#0b131e] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`relative z-30 hidden h-full shrink-0 flex-col shadow-lg transition-all duration-300 lg:flex ${
          sidebarCollapsed ? "w-[72px]" : "w-60"
        }`}
      >
        <button
          type="button"
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          aria-label="Toggle Sidebar"
          className="absolute top-12 -right-3 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200/80 bg-white text-emerald-700 shadow-md transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-[#1a293b] dark:text-emerald-400"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar matching asnawiyyah.or.id/admin */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 bg-white px-4 dark:border-slate-800 dark:bg-[#0f1926] sm:px-5">
          {/* Left: Mobile Menu + Breadcrumb */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="hidden items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 sm:inline-flex">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                Admin
              </span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              <span className="truncate rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {title}
              </span>
            </div>
          </div>

          {/* Center: Search Bar (Alt+F) */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Cari menu & modul... (Alt+F)"
                className="w-full rounded-xl border border-slate-200/80 bg-slate-50 py-1.5 pr-14 pl-9 text-xs text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
              />
              <kbd className="pointer-events-none absolute right-2.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-900">
                Alt+F
              </kbd>
            </div>

            {searchOpen && filteredItems.length > 0 && (
              <div className="absolute top-full left-0 z-50 mt-1.5 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                {filteredItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(item.href);
                      }}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-xs hover:bg-emerald-50 dark:hover:bg-slate-800"
                    >
                      <Icon className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Quick Links, Theme, Notif, User Menu */}
          <div className="flex items-center gap-2">
            <a
              href="https://asnawiyyah.or.id"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 xl:inline-flex"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              <span>Web Publik</span>
            </a>

            <Link
              href="/tautan-sosmed"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 xl:inline-flex"
            >
              <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
              <span>Mobile App</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Ganti tema warna"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-amber-500" />
              )}
            </button>

            <Link
              href="/notifikasi"
              aria-label="Notifikasi"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Bell className="h-4 w-4" />
              {notifCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white shadow-xs">
                  {notifCount > 99 ? "99+" : notifCount}
                </span>
              )}
            </Link>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white py-1 pr-2.5 pl-1.5 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-extrabold text-white">
                  {initials}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                    {user?.name || "Admin"}{" "}
                    <span className="font-normal text-slate-400">
                      ({user?.role || "Admin"})
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Administrator Lembaga
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-3.5 py-2 dark:border-slate-800">
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-white">
                      {user?.name || "Admin"}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {user?.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => logout(false)}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Keluar dari Portal</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          {isRouteAllowed ? (
            children
          ) : (
            <div className="mx-auto mt-16 max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm dark:border-amber-900/50 dark:bg-slate-900">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Bell className="h-6 w-6" />
              </div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Akses Modul Dibatasi
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Peran akun Anda (
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {user?.role || "-"}
                </span>
                ) tidak memiliki izin untuk membuka halaman{" "}
                <span className="font-semibold">{title}</span>.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
