// Membuat pasangan kunci VAPID dan MENAMBAHKANNYA di akhir .env.local.
// Jalankan sekali: npm run vapid:buat. Kunci tidak dicetak ke layar.
// Baris terakhir yang berlaku jika sebuah variabel muncul dua kali di file env.
import { appendFileSync } from "node:fs";
import { generateVAPIDKeys } from "web-push";

if (process.env.VAPID_PRIVATE_KEY?.trim()) {
  console.log("Kunci VAPID sudah ada di .env.local, tidak dibuat ulang.");
  console.log("Mengganti kunci membuat semua langganan notifikasi lama tidak berlaku.");
  process.exit(0);
}

const kunci = generateVAPIDKeys();
appendFileSync(
  ".env.local",
  [
    "",
    "# Web Push (dibuat oleh npm run vapid:buat)",
    `NEXT_PUBLIC_VAPID_PUBLIC_KEY=${kunci.publicKey}`,
    `VAPID_PRIVATE_KEY=${kunci.privateKey}`,
    "VAPID_SUBJECT=mailto:tim@sigap-malang.id",
    "",
  ].join("\n"),
);
console.log("Kunci VAPID ditambahkan ke .env.local. Jalankan ulang npm run dev.");
console.log("Ganti VAPID_SUBJECT dengan email tim sebelum deploy.");
