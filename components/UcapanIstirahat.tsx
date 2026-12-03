"use client";

import { useEffect, useId, useRef } from "react";

const KALIMAT = [
  "Hari ini ada yang tertolong karena kamu siap. Sekarang giliranmu dijaga.",
  "Malang lebih tenang berkat orang seperti kamu.",
  "Lepas sepatunya, minum yang hangat, dan tarik napas panjang.",
  "Kebaikanmu hari ini mungkin diingat seseorang seumur hidup.",
  "Pulang dengan selamat, ya. Ada yang menunggu ceritamu di rumah.",
  "Tidur yang nyenyak. Kamu sudah melakukan yang terbaik.",
  "Jangan lupa makan. Pahlawan juga butuh tenaga.",
  "Setiap menit yang kamu berikan berarti untuk seseorang.",
  "Kamu sudah menjaga banyak orang. Beri waktu juga untuk dirimu.",
  "Capeknya semoga terbayar dengan istirahat yang menyenangkan.",
  "Terima kasih sudah hadir di saat orang lain paling membutuhkan.",
  "Istirahat sebentar, senyum sedikit, lalu kembali saat sudah siap.",
];

let terakhir = -1;

/** Kalimat acak, tidak sama dengan yang tampil sebelumnya. Panggil dari event handler. */
export function acakKalimat() {
  let i = Math.floor(Math.random() * (KALIMAT.length - 1));
  if (terakhir >= 0 && i >= terakhir) i += 1;
  terakhir = i;
  return KALIMAT[i]!;
}

/** Ucapan terima kasih beranimasi saat petugas berhenti menerima tugas atau admin keluar. Tampil selama dipasang di halaman. */
export function UcapanIstirahat({ untuk, kalimat, onTutup }: { untuk: string; kalimat: string; onTutup: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onTutup}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-labelledby={`${id}-judul`}
      aria-describedby={`${id}-isi`}
      className="ucapan"
    >
      <div className="ucapan-isi">
        <div className="ucapan-logo" aria-hidden="true">
          <span className="ucapan-cincin" />
          <span className="ucapan-cincin" />
          <span className="ucapan-tanda">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#242424" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h4l2-5 4 10 2-5h6" pathLength={1} />
            </svg>
          </span>
        </div>
        <p className="ucapan-baris text-xs font-semibold text-redup">SIGAP Malang</p>
        <h2 id={`${id}-judul`} className="ucapan-baris t-title">
          Terima kasih, {untuk}!
          <span className="block text-base leading-6 font-normal text-teks-2">Selamat beristirahat.</span>
        </h2>
        <p id={`${id}-isi`} className="ucapan-baris text-[15px] leading-6 text-teks-2">
          {kalimat}
        </p>
        <button type="button" autoFocus onClick={() => dialog.current?.close()} className="ucapan-baris btn btn-primer btn-lg btn-44 mt-2 w-full">
          Tutup
        </button>
      </div>
    </dialog>
  );
}
