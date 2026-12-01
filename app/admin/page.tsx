import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardDispatch } from "@/components/admin/DashboardDispatch";
import { requireRole } from "@/lib/auth";
import {
  ambilAntrean,
  ambilCctv,
  ambilInsidenBerjalan,
  ambilPenugasanAktif,
  ambilRingkasan,
  ambilRumahSakit,
  ambilUnitPeta,
  ambilWilayah,
} from "@/lib/queries/dispatch";
import { daftarJenisKejadian } from "@/lib/queries/laporan";

export const metadata: Metadata = { title: "Dispatch | SIGAP Malang" };

async function Isi() {
  await requireRole("admin");
  const [ringkasan, antrean, insiden, unit, rumahSakit, cctv, penugasan, wilayah, jenis] = await Promise.all([
    ambilRingkasan(),
    ambilAntrean(),
    ambilInsidenBerjalan(),
    ambilUnitPeta(),
    ambilRumahSakit(),
    ambilCctv(),
    ambilPenugasanAktif(),
    ambilWilayah(),
    daftarJenisKejadian(),
  ]);
  return (
    <DashboardDispatch
      data={{ ringkasan, antrean, insiden, unit, rumahSakit, cctv, penugasan, wilayah, jenis, waktuServer: ringkasan.waktu_server }}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6 text-redup">Memuat dashboard dispatch…</p>}>
      <Isi />
    </Suspense>
  );
}
