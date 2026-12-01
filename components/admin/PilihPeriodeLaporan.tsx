"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function PilihPeriodeLaporan({ nilai, opsi }: { nilai: string; opsi: { nilai: string; label: string }[] }) {
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  return (
    <label className="label flex flex-col gap-1">
      Periode
      <select
        value={nilai}
        disabled={memuat}
        onChange={(e) => mulai(() => router.push(`/admin/laporan?periode=${e.target.value}`, { scroll: false }))}
        className="input input-44 font-normal"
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
