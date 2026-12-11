"use client";
import React from "react";
import { normalizeDriveImageUrl } from "@/lib/drive";

export default function LogoMadrasah({
  logoUrl,
  size = 54,
}: {
  logoUrl?: string;
  size?: number;
}) {
  const cleanUrl = normalizeDriveImageUrl(logoUrl || "");

  if (cleanUrl) {
    return (
      <img
        src={cleanUrl}
        alt="Logo Madrasah Asmaul Husna"
        style={{ width: size, height: size }}
        className="rounded-full object-cover border-2 border-[#D4AF37] shadow-md bg-white"
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="rounded-full shadow-md shrink-0"
    >
      <circle cx="60" cy="60" r="58" fill="#0F4C5C" stroke="#D4AF37" strokeWidth="4" />
      <circle cx="60" cy="60" r="51" fill="none" stroke="#0F5132" strokeWidth="4" />
      <circle cx="60" cy="60" r="47" fill="none" stroke="#D4AF37" strokeWidth="1.5" />
      <path
        d="M35 82 L35 50 Q60 22 85 50 L85 82 Z"
        fill="none"
        stroke="#D4AF37"
        strokeWidth="3"
      />
      <circle cx="60" cy="40" r="6" fill="#D4AF37" />
      <circle cx="63" cy="38" r="5" fill="#0F4C5C" />
      <path
        d="M42 74 L60 68 L78 74 L78 62 L60 56 L42 62 Z"
        fill="#F8F7F2"
        stroke="#D4AF37"
        strokeWidth="2"
      />
      <path d="M46 84 L74 76 M74 84 L46 76" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
