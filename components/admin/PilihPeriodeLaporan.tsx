"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function PilihPeriodeLaporan({ nilai, opsi }: { nilai: string; opsi: { nilai: string; label: string }[] }) {
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  return (
    <label className="flex flex-col gap-1 text-sm font-bold">
      Periode
      <select
        value={nilai}
        disabled={memuat}
        onChange={(e) => mulai(() => router.push(`/admin/laporan?periode=${e.target.value}`, { scroll: false }))}
        className="min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 text-[15px] font-normal"
      >
        {opsi.map((o) => (
          <option key={o.nilai} value={o.nilai}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
