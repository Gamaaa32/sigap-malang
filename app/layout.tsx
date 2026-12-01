import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIGAP Malang",
  description:
    "Koordinasi ambulans dan polisi untuk kecelakaan lalu lintas di Kota Malang.",
};

/* Font: Segoe UI bawaan Windows, Selawik (public/fonts, lisensi OFL) sebagai cadangan. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
