# Desain SIGAP Malang

Gaya: Microsoft Fluent 2 dengan permukaan kaca (acrylic). Abu netral, hitam arang untuk aksi utama, dan kuning SIGAP yang dipakai hemat: logo, garis penanda tab atau menu aktif, sorotan baris terpilih, grafik, dan peringatan darurat 112. Status selalu disertai label teks, tidak dibedakan dengan warna saja.

Sumber visual: mockup statis di `design/fluent/*.html` (buka `design/fluent/README.html`). Seluruh token dan kelas komponen ada di `design/fluent/assets/fluent.css` dan sudah diterjemahkan ke `app/globals.css`. Mockup lama di `design/screens/*.dc.html` tidak dipakai lagi untuk tampilan, hanya sebagai arsip copy.

## Token warna (`app/globals.css`, blok `@theme`)

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `ink` | `#1F1F1F` | tombol utama, segmen terpilih |
| `teks` / `teks-2` | `#242424` / `#424242` | teks utama / teks tab dan menu |
| `redup` | `#616161` | teks sekunder, label statistik |
| `latar` | `#F4F4F2` | latar halaman, ditambah gradasi kuning sangat halus |
| `permukaan`, `permukaan-2`, `permukaan-3` | `#FFFFFF`, `#FAFAFA`, `#F0F0F0` | kartu, kotak angka, latar badge netral |
| `garis` / `garis-lembut` | `#D1D1D1` / `#E0E0E0` | border input dan tombol / pemisah |
| `kuning` | `#F2B705` | logo, indikator aktif, bar grafik |
| `kuning-teks` | `#7A5300` | link, teks di atas kuning muda |
| `terpilih` | `#FFF6D6` | baris atau pilihan yang sedang dipilih |
| `ambulans` | `#00666D` (latar `#E6F5F6`) | badge dan penanda ambulans |
| `polisi` | `#0F548C` (latar `#EBF3FC`) | badge dan penanda polisi |
| `berat` | `#C50F1F` (latar `#FDF3F4`) | keparahan berat, error, label insiden |
| `sedang` | `#BC4B09` (latar `#FFF9F5`) | keparahan sedang, status bertugas |
| `ringan` / `tersedia` | `#107C10` (latar `#F1FAF1`) | keparahan ringan, unit tersedia, sukses |
| `bertugas-peta` | `#616161` | penanda unit yang sedang bertugas |

## Tipografi

Tanpa Google Fonts. Urutan font: Segoe UI Variable, Segoe UI, lalu Selawik (font cadangan resmi Microsoft, lisensi OFL, di `public/fonts`), lalu font sistem.

| Kelas | Ukuran | Pemakaian |
| --- | --- | --- |
| `t-display` | 600, 32/40 px (26 px di HP) | judul halaman publik dan warga |
| `t-title` | 600, 24/32 px | judul halaman admin dan petugas |
| `t-subtitle` | 600, 20/28 px | judul bagian |
| `t-section` | 600, 16/22 px | judul kartu |
| dasar | 400, 14/20 px | isi |
| `t-caption`, `hint` | 12/16 px | keterangan |
| `font-mono` | Cascadia Mono, Consolas | kode insiden, kode unit, jam, email |

Judul memakai huruf kalimat (sentence case), bukan huruf kapital semua.

## Komponen (`@layer components` di `app/globals.css`)

- `appbar`: header kaca setinggi 48 px, menempel di atas.
- `tab`: TabList dengan garis bawah kuning untuk halaman aktif (publik dan warga).
- `nav-item`: NavPane admin dengan indikator kuning di kiri.
- `m-tab`: tab bar bawah HP dengan indikator kuning di atas (warga dan petugas).
- `btn`, `btn-primer`, `btn-halus`, `btn-bahaya`, `btn-lg`: radius 4 px. Tambahkan `btn-44` agar target sentuh minimal 44 px.
- `input` (+ `input-44`), `label`, `wajib`, `hint`: input bergaris bawah gelap saat fokus.
- `seg`: tombol segmen (periode, tab data master).
- `chip`: pilihan jenis kejadian.
- `kartu`, `kartu-kepala`: kartu kaca radius 8 px.
- `pesan` + `pesan-darurat`, `pesan-info`, `pesan-bahaya`, `pesan-peringatan`, `pesan-sukses`: kotak pesan dengan ikon.
- `badge` + `badge-kuning`, `badge-biru`, `badge-teal`, `badge-gelap`, `badge-ok`, `badge-peringatan`, `badge-bahaya`, `badge-garis`: badge kotak kecil radius 4 px, bukan pil.
- `stat-k`, `stat-v`: statistik dalam satu panel dengan pemisah vertikal.
- `tabel`, `bar`, `kaca`, `kaca-bening`, `logo-mark`.
- Komponen React bersama di `components/ui.tsx`: `Ikon`, `LogoSigap`, `TandaSigap`, `PesanDarurat`, `Pesan`, `Footer`, `Avatar`.
- Ikon: SVG garis, stroke 1.5. Tanpa emoji.
- Fokus: outline 2 px warna teks, offset 1 px. Hormati `prefers-reduced-motion`.

## Layar dan route

| Mockup | Route | Role |
| --- | --- | --- |
| `masuk.html`, `daftar.html` | `/masuk`, `/daftar` | semua |
| `berhasil-masuk.html` | transisi setelah masuk | semua |
| `index.html` | `/` | publik |
| `warga-lapor.html`, `warga-laporanku.html`, `warga-akun.html` | `/lapor`, `/laporanku`, `/akun` | user |
| `admin-dispatch.html` | `/admin` | admin |
| `admin-petugas.html`, `admin-unit.html` | `/admin/petugas`, `/admin/unit` | admin |
| `admin-laporan.html` | `/admin/laporan` | admin |
| `petugas-beranda.html`, `petugas-tugas.html`, `petugas-riwayat.html` | `/petugas`, `/petugas/tugas`, `/petugas/riwayat`, `/petugas/akun` | ambulans, polisi |

Layar polisi dan ambulans memakai komponen yang sama; yang berbeda hanya badge peran dan pemilihan rumah sakit (khusus ambulans).

## Globe

Halaman masuk dan daftar menampilkan globe titik berputar di belakang kartu kaca (`components/auth/Globe.tsx`, canvas 2D tanpa library, data daratan Natural Earth di `lib/globe-titik.ts`). Setelah berhasil masuk, globe berputar lalu zoom ke Kota Malang sebelum beranda sesuai peran terbuka. Globe berhenti saat tab tidak aktif dan diam bila `prefers-reduced-motion`.

## Peta

Leaflet + tile OpenStreetMap dengan atribusi "© OpenStreetMap contributors". Kontrol zoom dan legenda memakai gaya kaca. Penanda: laporan baru = belah ketupat kuning bergaris gelap; insiden = label merah berhuruf mono; ambulans = lingkaran teal berhuruf A; polisi = lingkaran biru berhuruf P; unit bertugas = abu; rumah sakit = kotak putih bergaris merah dengan tanda +; titik terpilih diberi cincin kuning.

## Copy penting

- Peringatan warga: "Ada korban dan butuh pertolongan sekarang? Telepon 112."
- Daftar dengan domain petugas: "Domain ini khusus petugas. Akun petugas hanya dibuat oleh admin SIGAP, tidak bisa daftar sendiri."
- Lokasi petugas: "Lokasi hanya terkirim selama SIGAP terbuka."
- Saran unit: "Jarak garis lurus dari fungsi cari_unit_terdekat(). Keputusan akhir tetap di operator."

## Gaya tulisan

Hindari tanda pisah panjang (em dash) dan titik tengah sebagai pemisah di teks antarmuka. Pakai koma, titik dua, kurung, atau pisahkan menjadi elemen sendiri. Rentang ditulis dengan kata "sampai".
