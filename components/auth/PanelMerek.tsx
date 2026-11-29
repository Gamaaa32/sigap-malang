import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Bumi } from "@/components/auth/Bumi";

/** Panel kiri halaman masuk/daftar (design/screens/Main.dc.html). */
export function PanelMerek() {
  return (
    <aside className="area-gelap relative isolate flex flex-[1_1_460px] flex-col gap-5 overflow-hidden bg-ink px-4 py-6 text-permukaan *:relative *:z-10 sm:gap-8 sm:px-12 sm:py-10">
      {/* Bumi besar sebagai latar: pusatnya di tepi kanan atas panel, hanya sebagian yang terlihat. */}
      <Bumi className="pointer-events-none absolute! top-[calc(32%-68vh)] right-[-68vh] z-0! hidden h-[136vh] w-[136vh] opacity-45 [mask-image:linear-gradient(to_right,transparent_15%,black_60%)] sm:block" />

      <Logo />

      <div className="mt-auto flex max-w-[520px] flex-col gap-[18px]">
        <h1 className="font-judul text-[32px] leading-[0.95] font-black uppercase [font-stretch:75%] sm:text-[64px]">
          Koordinasi cepat untuk kecelakaan di jalan
        </h1>
        <p className="hidden text-lg text-[#C9CED6] sm:block">
          Laporan diverifikasi operator, ambulans dan polisi terdekat ditugaskan, dan setiap menit tercatat sampai
          selesai.
        </p>
      </div>

      <div role="note" className="flex max-w-[520px] items-center gap-4 rounded-[14px] bg-kuning px-4 py-3 sm:px-5 sm:py-[18px] text-ink">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="flex-none"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
        </svg>
        <span className="flex flex-col leading-[1.35]">
          <strong className="text-lg">Keadaan darurat? Telepon 112</strong>
          <span className="text-sm">SIGAP membantu koordinasi, bukan pengganti panggilan darurat.</span>
        </span>
      </div>

      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 self-start font-bold text-permukaan underline underline-offset-4 hover:text-kuning"
      >
        Lihat peta titik rawan tanpa login
      </Link>
    </aside>
  );
}
