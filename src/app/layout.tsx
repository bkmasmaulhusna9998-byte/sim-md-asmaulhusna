import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIM Madrasah Asmaul Husna",
  description: "Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan Sosial Asmaul Husna",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F8F7F2] text-slate-800 antialiased">
        <div className="striping-header-bar w-full" />
        {children}
      </body>
    </html>
  );
}
