'use client';

import { useState } from 'react';
import Link from 'next/link';

export type TemaSim = {
  warnaUtama: string;
  warnaAksen: string;
  jenisFont: string;
  gayaLatar: string;
  urlLatarCustom?: string | null;
};

export type MenuItem = {
  id: string;
  label: string;
  badge?: string;
  disabled?: boolean;
};

type Props = {
  tema: TemaSim;
  menus: MenuItem[];
  activeMenu: string;
  onSelectMenu: (id: string) => void;
  isInternal?: boolean;
  staffInfo?: string;
  children: React.ReactNode;
};

export default function SimShellLayout({
  tema,
  menus,
  activeMenu,
  onSelectMenu,
  isInternal = false,
  staffInfo,
  children,
}: Props) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className={`min-h-screen flex flex-col md:flex-row ${tema.jenisFont} ${tema.gayaLatar} text-slate-800`}
      style={
        tema.urlLatarCustom
          ? {
              backgroundImage: `url(${tema.urlLatarCustom})`,
              backgroundSize: 'cover',
              backgroundAttachment: 'fixed',
            }
          : undefined
      }
    >
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
        />
      )}

      {/* SIDEBAR MENU DI KIRI LAYAR */}
      <aside
        style={{ backgroundColor: tema.warnaUtama }}
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-72 md:w-64 text-white flex flex-col justify-between transition-transform duration-200 ease-in-out shadow-xl shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-5 overflow-y-auto">
          <div className="flex flex-col items-center text-center pb-5 border-b border-white/15">
            <div
              className="w-20 h-20 rounded-full p-0.5 shadow-md overflow-hidden bg-white shrink-0"
              style={{ border: `3px solid ${tema.warnaAksen}` }}
            >
              <img
                src="/logo-asmaul-husna.png"
                alt="Logo Madrasah Asmaul Husna"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <h1 className="font-bold text-sm tracking-wide mt-3 leading-snug">
              MADRASAH ASMAUL HUSNA
            </h1>
            <span
              className="text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-1.5 text-slate-900"
              style={{ backgroundColor: tema.warnaAksen }}
            >
              {isInternal ? 'PANEL INTERNAL' : 'PORTAL SIM TPA'}
            </span>
            {staffInfo && <p className="text-[11px] text-white/80 mt-1.5">{staffInfo}</p>}
          </div>

          <nav className="mt-5 space-y-1.5">
            {menus.map((item) => {
              const aktif = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => {
                    if (!item.disabled) {
                      onSelectMenu(item.id);
                      setMobileMenuOpen(false);
                    }
                  }}
                  style={
                    aktif && !item.disabled
                      ? { backgroundColor: tema.warnaAksen, color: '#0f172a' }
                      : undefined
                  }
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between transition ${
                    item.disabled
                      ? 'opacity-40 cursor-not-allowed text-white/60'
                      : aktif
                      ? 'font-bold shadow-sm'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 text-white ml-2 shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/15 text-[11px] text-white/75 text-center">
          Yayasan Pendidikan & Sosial Asmaul Husna
        </div>
      </aside>

      {/* AREA KANAN: TOPBAR + KONTEN */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka Menu"
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <img
              src="/logo-asmaul-husna.png"
              alt="Logo"
              className="w-8 h-8 rounded-full object-cover md:hidden shrink-0 border border-amber-500"
            />
            <span className="font-bold text-xs sm:text-sm text-slate-800 truncate">
              SIM MADRASAH ASMAUL HUSNA
            </span>
          </div>

          <div className="shrink-0">
            {!isInternal ? (
              <Link
                href="/login-staff"
                style={{ backgroundColor: tema.warnaUtama }}
                className="inline-flex items-center gap-1.5 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl shadow-sm hover:opacity-95 transition"
              >
                Login Internal
              </Link>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl border border-slate-300 transition"
              >
                Portal Umum
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
