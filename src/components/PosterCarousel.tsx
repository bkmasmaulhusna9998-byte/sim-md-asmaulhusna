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
      if (diff > 45) goNext();
      else if (diff < -45) goPrev();
    }
    touchStartX.current = null;
    setPaused(false);
  };

  return (
    <div
      className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200/80 bg-[#07261C] select-none group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((item: any, idx: number) => {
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
              className="relative w-full shrink-0 aspect-[2.3/1] overflow-hidden text-left focus:outline-none bg-[#083324]"
            >
              <img
                src={imgSrc}
                alt={item.judul || "Poster Kegiatan Masjid Asmaul Husna"}
                className={`w-full h-full ${item.modeTampil === "contain" ? "object-contain" : "object-cover"}`}
              />
              <div className="absolute bottom-2.5 right-3 sm:bottom-4 sm:right-5 px-3 py-1 sm:py-1.5 rounded-full bg-slate-950/60 backdrop-blur-md text-white text-[10px] sm:text-xs font-bold border border-white/20 hover:bg-[#0F5132] transition">
                {isPureAd ? "Lihat Info Iklan →" : "Lihat Detail & Infaq →"}
              </div>
            </button>
          );
        })}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Poster sebelumnya"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/45 hover:bg-slate-950/70 text-white backdrop-blur-sm items-center justify-center transition opacity-0 group-hover:opacity-100"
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
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/45 hover:bg-slate-950/70 text-white backdrop-blur-sm items-center justify-center transition opacity-0 group-hover:opacity-100"
          >
            ›
          </button>

          <div className="absolute bottom-2.5 left-4 sm:bottom-4 sm:left-6 flex items-center gap-1.5">
            {slides.map((_: any, i: number) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                  i === index
                    ? "w-6 sm:w-7 bg-[#E6C768] shadow"
                    : "w-1.5 sm:w-2 bg-white/60 hover:bg-white/90"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
