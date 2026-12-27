"use client";
import React, { useEffect, useRef, useState } from "react";
import { normalizeDriveImageUrl } from "@/lib/drive";

export default function PosterCarousel({
  phbiList,
  onSelectPhbi,
}: {
  phbiList: any[];
  onSelectPhbi: (item: any) => void;
}) {
  const defaultSlides = [
    {
      id: -1,
      judul: "Maulid Nabi Muhammad SAW",
      kategori: "PHBI",
      tanggal: "Agenda PHBI",
      deskripsi: "Masjid & Madrasah Asmaul Husna",
      posterUrl: "/posters/phbi-maulid-nabi.png",
      urutanBanner: 1,
      modeTampil: "cover",
    },
    {
      id: -2,
      judul: "Isra' Mi'raj Nabi Muhammad SAW",
      kategori: "PHBI",
      tanggal: "Agenda PHBI",
      deskripsi: "Masjid & Madrasah Asmaul Husna",
      posterUrl: "/posters/phbi-isra-miraj.png",
      urutanBanner: 2,
      modeTampil: "cover",
    },
    {
      id: -3,
      judul: "Ramadhan Berkah & Santunan Yatim",
      kategori: "Program Masjid",
      tanggal: "Program Masjid",
      deskripsi: "Masjid & Madrasah Asmaul Husna",
      posterUrl: "/posters/phbi-ramadhan.png",
      urutanBanner: 3,
      modeTampil: "cover",
    },
  ];

  const activeBanner = (phbiList || [])
    .filter((p: any) => p.statusAktif === "AKTIF" && (p.tampilDiBanner ?? 1) === 1)
    .sort((a: any, b: any) => Number(a.urutanBanner || 1) - Number(b.urutanBanner || 1) || a.id - b.id);

  const slides = activeBanner.length >= 1 ? activeBanner.slice(0, 10) : defaultSlides;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setPaused(true);
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (diff > 40) goNext();
      else if (diff < -40) goPrev();
    }
    touchStartX.current = null;
    setPaused(false);
  };

  return (
    <div
      className="relative w-full aspect-[2.3/1] rounded-2xl overflow-hidden shadow-md border border-slate-200/90 bg-[#083324] select-none group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Crossfade bertumpuk: tidak ada tepi slide sebelah yang bocor saat bergeser */}
      {slides.map((item: any, idx: number) => {
        const isActive = idx === index;
        const imgSrc = normalizeDriveImageUrl(item.posterUrl || "") || "/posters/phbi-maulid-nabi.png";
        const isPureAd =
          item.kategori === "Iklan / Banner" &&
          Number(item.nominalSaran || 0) <= 0 &&
          !item.noRekening &&
          !item.qrisUrl;

        return (
          <button
            key={item.id ?? idx}
            type="button"
            onClick={() => onSelectPhbi(item)}
            tabIndex={isActive ? 0 : -1}
            aria-hidden={!isActive}
            className={`absolute inset-0 w-full h-full overflow-hidden text-left focus:outline-none bg-[#083324] transition-opacity duration-500 ease-out ${
              isActive ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <img
              src={imgSrc}
              alt={item.judul || "Poster Kegiatan Masjid Asmaul Husna"}
              className={`block w-full h-full ${item.modeTampil === "contain" ? "object-contain" : "object-cover"}`}
            />
            <span className="absolute bottom-2 right-2.5 sm:bottom-2.5 sm:right-3 px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur-md text-white text-[10px] font-bold border border-white/20 hover:bg-[#0F5132] transition whitespace-nowrap">
              {isPureAd ? "Info Iklan →" : "Detail & Infaq →"}
            </span>
          </button>
        );
      })}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Poster sebelumnya"
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-slate-950/50 hover:bg-slate-950/75 text-white text-base leading-none backdrop-blur-sm items-center justify-center transition opacity-0 group-hover:opacity-100"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Poster berikutnya"
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-slate-950/50 hover:bg-slate-950/75 text-white text-base leading-none backdrop-blur-sm items-center justify-center transition opacity-0 group-hover:opacity-100"
          >
            ›
          </button>

          <div className="absolute bottom-2.5 left-3 z-20 flex items-center gap-1.5">
            {slides.map((_: any, i: number) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index
                    ? "w-5 bg-[#E6C768] shadow"
                    : "w-1.5 bg-white/60 hover:bg-white/90"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
