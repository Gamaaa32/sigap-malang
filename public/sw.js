// Service worker SIGAP: menampilkan Web Push dan menangani ketukan notifikasi.
// Tampilan notifikasi (posisi, suara, lama tampil) diatur sistem HP, bukan website.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // payload bukan JSON: pakai isi bawaan
  }
  const opsi = {
    body: data.isi || "Buka SIGAP untuk melihat tugas.",
    icon: "/icon/192",
    badge: "/icon/badge",
    lang: "id",
    tag: data.tag || "sigap",
    renotify: true,
    requireInteraction: data.penting !== false,
    vibrate: [300, 120, 300, 120, 300],
    data: { url: data.url || "/petugas/tugas", rute: data.rute || null },
    actions: data.rute
      ? [
          { action: "buka", title: "Buka tugas" },
          { action: "rute", title: "Lihat rute" },
        ]
      : [],
  };
  event.waitUntil(self.registration.showNotification(data.judul || "SIGAP Malang", opsi));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url, rute } = event.notification.data || {};

  if (event.action === "rute" && rute) {
    event.waitUntil(self.clients.openWindow(rute));
    return;
  }

  const tujuan = new URL(url || "/petugas/tugas", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const jendela = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const sigap = jendela.find((j) => new URL(j.url).origin === self.location.origin);
      if (sigap) {
        try {
          await sigap.focus();
          await sigap.navigate(tujuan);
          return;
        } catch {
          // halaman belum dikendalikan service worker ini: buka jendela baru
        }
      }
      await self.clients.openWindow(tujuan);
    })(),
  );
});
