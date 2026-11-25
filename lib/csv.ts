/**
 * Satu sel CSV. Sel yang diawali = + - @ bisa dijalankan Excel sebagai rumus, jadi diberi
 * tanda petik tunggal; angka (termasuk negatif, koma desimal) dibiarkan.
 */
export function selCsv(nilai: string | null | undefined): string {
  let v = nilai ?? "";
  if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(,\d+)?$/.test(v)) v = "'" + v;
  return /[";\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v;
}

/** CSV untuk Excel Indonesia: pemisah titik koma, baris CRLF, diawali BOM UTF-8. */
export function buatCsv(kolom: readonly string[], baris: Record<string, string | null>[]): string {
  const isi = [kolom.join(";"), ...baris.map((b) => kolom.map((k) => selCsv(b[k])).join(";"))];
  return `﻿${isi.join("\r\n")}\r\n`;
}
