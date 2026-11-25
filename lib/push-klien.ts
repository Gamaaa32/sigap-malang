// Helper Web Push di browser (dipakai beranda petugas dan tombol Keluar).

export function pushDidukung(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function perangkatIos(): boolean {
  if (typeof navigator === "undefined") return false;
  // iPadOS mengaku sebagai Mac, dibedakan dari layar sentuhnya.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

export function terpasang(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function bytesDariBase64Url(teks: string): Uint8Array<ArrayBuffer> {
  const b64 = teks.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(teks.length / 4) * 4, "=");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export async function daftarkanSw(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  return navigator.serviceWorker.ready;
}

export async function langgananSekarang(): Promise<PushSubscription | null> {
  if (!pushDidukung()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

async function simpan(sub: PushSubscription) {
  const { endpoint, keys } = sub.toJSON();
  const res = await fetch("/api/push/langganan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint, keys }),
  });
  if (!res.ok) {
    const d = (await res.json().catch(() => ({}))) as { pesan?: string };
    throw new Error(d.pesan ?? "Langganan notifikasi gagal disimpan.");
  }
}

/** Buat (atau pakai ulang) langganan push perangkat ini dan simpan di server. Izin harus sudah diberikan. */
export async function aktifkanLangganan(): Promise<void> {
  const kunci = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!kunci) throw new Error("Kunci VAPID belum diisi di server.");
  const reg = await daftarkanSw();
  const opsi = { userVisibleOnly: true, applicationServerKey: bytesDariBase64Url(kunci) };
  let sub: PushSubscription;
  try {
    sub = await reg.pushManager.subscribe(opsi);
  } catch (err) {
    // Langganan lama memakai kunci VAPID berbeda: hapus lalu buat ulang.
    const lama = await reg.pushManager.getSubscription();
    if (!lama) throw err;
    await lama.unsubscribe();
    sub = await reg.pushManager.subscribe(opsi);
  }
  await simpan(sub);
}

/** Hentikan push di perangkat ini, dipakai saat keluar agar tugas tidak terkirim ke perangkat yang sudah logout. */
export async function matikanLangganan(): Promise<void> {
  const sub = await langgananSekarang();
  if (!sub) return;
  await fetch("/api/push/langganan", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  }).catch(() => undefined);
  await sub.unsubscribe();
}
