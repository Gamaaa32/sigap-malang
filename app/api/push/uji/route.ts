import { json } from "@/lib/api";
import { aksiPetugas } from "@/lib/api-petugas";
import { kirimPushKeUser } from "@/lib/push";

/** POST /api/push/uji — kirim notifikasi uji hanya ke perangkat milik pemanggil. */
export const POST = aksiPetugas(async ({ petugas }) => {
  const hasil = await kirimPushKeUser(petugas.id, {
    judul: "UJI NOTIFIKASI · SIGAP",
    isi: "Notifikasi tugas darurat akan muncul seperti ini.",
    tag: "uji",
    url: "/petugas",
    penting: false,
  });
  if (hasil.terkirim === 0) {
    return json({ ...hasil, pesan: "Notifikasi uji tidak terkirim. Izinkan ulang notifikasi di perangkat ini." }, 502);
  }
  return json(hasil);
});
