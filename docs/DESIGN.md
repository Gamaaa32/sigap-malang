# Desain — SIGAP Malang

Gaya: rambu lalu lintas. Hitam pekat dan kuning untuk identitas; merah, oranye, dan hijau khusus untuk status dan keparahan, selalu disertai label teks. Semua pasangan warna di bawah sudah dicek lolos kontras WCAG AA.

Sumber visual: kanvas desain interaktif dan file `design/screens/*.dc.html`. File `.dc.html` memakai sintaks template kanvas (`{{...}}`, `<sc-for>`, `<sc-if>`), jadi bacalah sebagai referensi markup, ukuran, warna, dan copy, lalu bangun ulang dengan React + Tailwind.

## Token warna

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `ink` | `#14181F` | teks utama, header gelap, tombol utama |
| `kuning` | `#FFC72C` | aksen merek, teks tombol utama di atas `ink`, banner 112 |
| `latar` | `#F5F4EF` | latar halaman |
| `permukaan` | `#FFFFFF` | kartu |
| `redup` | `#5B6370` | teks sekunder (lolos di putih dan `latar`) |
| `garis` | `#C9C6BC` / `#E2DFD6` | border input / pemisah |
| `fokus` | `#1E4FD8` | link dan cincin fokus |
| `ambulans` | `#0E7490` (latar chip `#CFFAFE`) | header dan chip ambulans |
| `polisi` | `#1E40AF` (latar chip `#DBEAFE`) | header dan chip polisi |
| `berat` | `#B42318` (latar `#FEE4E2`) | keparahan berat, error |
| `sedang` | `#93370D` teks, `#B54708` titik (latar `#FEF0C7`) | keparahan sedang, status bertugas |
| `ringan` | `#3F6212` (latar `#ECFCCB`) | keparahan ringan |
| `tersedia` | `#067647` (latar `#DCFAE6`) | unit tersedia, sukses |
| `bertugas-peta` | `#5B6370` | latar penanda unit bertugas di peta (teks putih 6.06:1) |
| `nonaktif` | `#8E8A80` | hanya untuk titik/elemen tanpa teks (putih di atasnya hanya 3.44:1) |

## Tipografi (Google Fonts)

| Peran | Font | Aturan |
| --- | --- | --- |
| Judul | Archivo, `font-stretch` 75–85%, berat 800–900, huruf kapital | H1 halaman 40–64 px, judul kartu 20–28 px |
| Isi | Public Sans 400–800 | dasar 16 px (15 px di dashboard admin), tinggi baris 1.45–1.5 |
| Kode dan waktu | JetBrains Mono 500/700 | kode insiden, plat, jam, email petugas |

## Komponen

- Tombol utama: latar `ink`, teks `kuning`, Archivo kapital, tinggi 50–60 px, radius 12–14 px.
- Tombol sekunder: putih, border `garis` 1.5 px. Tombol bahaya: teks `berat` tanpa latar.
- Chip status: pil, teks 12 px tebal, pasangan warna dari tabel token.
- Kartu: radius 14–18 px, latar putih di atas `latar`, tanpa bayangan berat.
- Stepper status penugasan: 4 segmen (`ditugaskan`, `berangkat`, `di lokasi`, `selesai`) dengan label dan jam.
- Menu bawah HP: 3–4 item, ikon garis + label, tinggi 56 px.
- Ikon: SVG garis (stroke 2). Tanpa emoji.
- Fokus: outline 3 px `fokus`, offset 2 px. Hormati `prefers-reduced-motion`.

## Layar dan route

| File desain | Route | Role |
| --- | --- | --- |
| `Main.dc.html` | `/masuk`, `/daftar` | semua |
| `Publik-Peta.dc.html` | `/` | publik |
| `M-User-Lapor.dc.html` | `/lapor`, `/laporanku` | user |
| `Admin-Dispatch.dc.html` | `/admin` | admin |
| `Admin-Petugas.dc.html` | `/admin/petugas`, `/admin/unit` | admin |
| `Admin-Laporan.dc.html` | `/admin/laporan` | admin |
| `M-Ambulans-Beranda.dc.html`, `M-Polisi-Beranda.dc.html` | `/petugas`, `/petugas/riwayat`, `/petugas/akun` | ambulans, polisi |
| `M-Ambulans.dc.html`, `M-Polisi.dc.html` | `/petugas/tugas` | ambulans, polisi |
| `M-Ambulans-Notif.dc.html`, `M-Polisi-Notif.dc.html` | (notifikasi sistem, isi dari service worker) | ambulans, polisi |

Layar polisi dan ambulans memakai komponen yang sama; yang berbeda hanya warna header (`polisi` / `ambulans`), label role, dan pemilihan rumah sakit (khusus ambulans).

## Peta

`design/assets/peta-malang.svg` hanya ilustrasi. Implementasi memakai Leaflet + tile OpenStreetMap dengan atribusi "© OpenStreetMap contributors". Penanda: laporan baru = belah ketupat kuning bergaris hitam; insiden = label merah; ambulans = lingkaran `ambulans` berhuruf A; polisi = lingkaran `fokus` berhuruf P; unit bertugas = abu `bertugas-peta`; rumah sakit = kotak putih bergaris merah dengan tanda +.

## Copy penting

- Banner warga: "Ada korban dan butuh pertolongan sekarang? Telepon 112."
- Daftar dengan domain petugas: "Domain ini khusus petugas. Akun petugas hanya dibuat oleh admin SIGAP, tidak bisa daftar sendiri."
- Lokasi petugas: "Lokasi hanya terkirim selama halaman SIGAP terbuka."
- Saran unit: "Jarak garis lurus dari fungsi cari_unit_terdekat(). Keputusan akhir tetap di operator."
