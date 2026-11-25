/** Gambar ikon SIGAP untuk ImageResponse. `porsi` = lebar logo terhadap kanvas. */
export function GambarIkon({ ukuran, porsi }: { ukuran: number; porsi: number }) {
  const s = Math.round(ukuran * porsi);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#14181F",
      }}
    >
      <svg width={s} height={s} viewBox="0 0 44 44">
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
    </div>
  );
}
