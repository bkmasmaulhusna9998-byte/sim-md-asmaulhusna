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
      <body className="min-h-screen bg-[#F6F5EE] text-slate-800 antialiased overflow-x-hidden relative">
        <div className="wavy-page-bg no-print" aria-hidden="true" />
        <div className="relative z-10 min-h-screen flex flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
