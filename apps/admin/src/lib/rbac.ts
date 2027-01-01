export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  SUPER_ADMIN: [
    "dashboard.view",
    "santri.manage",
    "wali.manage",
    "perpulangan.manage",
    "kedisiplinan.manage",
    "tahfidz.manage",
    "pegawai.manage",
    "ppdb.manage",
    "cms.manage",
    "users.manage",
  ],
  ADMIN: [
    "dashboard.view",
    "santri.manage",
    "wali.manage",
    "perpulangan.manage",
    "kedisiplinan.manage",
    "tahfidz.manage",
    "pegawai.manage",
    "ppdb.manage",
    "cms.manage",
    "users.manage",
  ],
  PENGASUH: [
    "dashboard.view",
    "santri.manage",
    "perpulangan.manage",
    "kedisiplinan.manage",
    "tahfidz.manage",
    "pegawai.manage",
  ],
  BENDAHARA: ["dashboard.view", "santri.manage", "ppdb.manage"],
  PENGURUS: [
    "dashboard.view",
    "santri.manage",
    "wali.manage",
    "perpulangan.manage",
    "kedisiplinan.manage",
  ],
  ASATIDZ: ["dashboard.view", "tahfidz.manage"],
  EDITOR: ["dashboard.view", "cms.manage"],
};

export const ROUTE_PERMISSION_MAP: Record<string, string> = {
  "/": "dashboard.view",
  "/santri": "santri.manage",
  "/unit-kegiatan": "santri.manage",
  "/program": "santri.manage",
  "/jadwal-kegiatan": "santri.manage",
  "/wali-santri": "wali.manage",
  "/perpulangan": "perpulangan.manage",
  "/kedisiplinan": "kedisiplinan.manage",
  "/tahfidz": "tahfidz.manage",
  "/tahfidz-evaluasi": "tahfidz.manage",
  "/pegawai": "pegawai.manage",
  "/keaktifan-asatidz": "pegawai.manage",
  "/izin-asatidz": "pegawai.manage",
  "/ppdb": "ppdb.manage",
  "/alumni": "ppdb.manage",
  "/berita": "cms.manage",
  "/banner": "cms.manage",
  "/galeri": "cms.manage",
  "/profil-lembaga": "cms.manage",
  "/tautan-sosmed": "cms.manage",
  "/notifikasi": "cms.manage",
  "/users": "users.manage",
  "/roles": "users.manage",
  "/pengaturan": "users.manage",
};

export function hasRouteAccess(
  role: string | undefined,
  permissions: string[],
  href: string
): boolean {
  const normalizedRole = (role || "").toUpperCase();
  if (!normalizedRole) return false;
  if (normalizedRole === "SUPER_ADMIN") return true;
  if (
    normalizedRole === "ADMIN" &&
    (href === "/users" || href === "/roles" || href === "/pengaturan")
  ) {
    return true;
  }

  const requiredPerm = ROUTE_PERMISSION_MAP[href];
  if (!requiredPerm) return true;
  if (permissions.length === 0) return true;
  return permissions.includes(requiredPerm);
}
