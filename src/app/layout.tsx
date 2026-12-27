import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIM Madrasah Asmaul Husna",
  description: "Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F7F6F0] text-slate-800 antialiased overflow-x-hidden">
        <div className="striping-header-bar w-full no-print" />
        {children}
      </body>
    </html>
  );
}
