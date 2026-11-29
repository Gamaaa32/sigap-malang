// Dipakai di klien dan server. Tidak berisi rahasia.

export const DAFTAR_ROLE = ["admin", "polisi", "ambulans", "user"] as const;
export type Role = (typeof DAFTAR_ROLE)[number];

export const LABEL_ROLE: Record<Role, string> = {
  admin: "ADMIN",
  polisi: "POLISI",
  ambulans: "AMBULANS",
  user: "WARGA",
};

/** Halaman utama tiap role setelah masuk (docs/ARSITEKTUR.md). */
export function berandaUntukRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "polisi":
    case "ambulans":
      return "/petugas";
    case "user":
      return "/"; // warga mendarat di peta publik; tombol Kirim laporan ada di header
  }
}

export type PerkiraanDomain = Role | "tidak_dikenal" | null;

/**
 * Perkiraan role dari domain email. HANYA untuk petunjuk di layar dan
 * penolakan pendaftaran publik. Otorisasi selalu memakai role di tabel users.
 */
export function perkiraanRoleDariEmail(email: string): PerkiraanDomain {
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return null;
  if (e.endsWith("@admin.sigap.id")) return "admin";
  if (e.endsWith("@polisi.sigap.id")) return "polisi";
  if (e.endsWith("@ambulans.sigap.id")) return "ambulans";
  if (e.endsWith(".sigap.id")) return "tidak_dikenal";
  return "user";
}

/** Sama dengan CHECK role_sesuai_email: role 'user' tidak boleh berdomain *.sigap.id. */
export function domainPetugas(email: string): boolean {
  return email.trim().toLowerCase().endsWith(".sigap.id");
}

export const PESAN_DOMAIN_PETUGAS =
  "Domain ini khusus petugas. Akun petugas hanya dibuat oleh admin SIGAP, tidak bisa daftar sendiri.";
