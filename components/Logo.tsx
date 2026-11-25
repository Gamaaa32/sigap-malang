import Link from "next/link";

/** Logo SIGAP (belah ketupat kuning + garis denyut), menaut ke peta publik. */
export function Logo({ warnaTeks = "text-permukaan" }: { warnaTeks?: string }) {
  return (
    <Link
      href="/"
      aria-label="SIGAP Malang, ke peta publik"
      className={`inline-flex items-center gap-3 self-start no-underline ${warnaTeks}`}
    >
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#FFC72C" />
        <path
          d="M11 23h6l3-6 4 11 3-5h6"
          fill="none"
          stroke="#14181F"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-judul text-[30px] font-black tracking-[0.02em] [font-stretch:75%]">SIGAP</span>
        <span className="text-[13px] font-semibold tracking-[0.08em] text-kuning">KOTA MALANG</span>
      </span>
    </Link>
  );
}
