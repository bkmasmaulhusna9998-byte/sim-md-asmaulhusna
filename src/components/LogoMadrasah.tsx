"use client";
import React from "react";
import { normalizeDriveImageUrl } from "@/lib/drive";

export default function LogoMadrasah({
  logoUrl,
  size = 48,
  className = "",
}: {
  logoUrl?: string;
  size?: number;
  className?: string;
}) {
  const cleanUrl = normalizeDriveImageUrl(logoUrl || "");
  const src = cleanUrl || "/logo-madrasah.png";

  return (
    <img
      src={src}
      alt="Logo Madrasah Asmaul Husna"
      style={{ width: size, height: size }}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith("/logo-madrasah.png")) {
          img.src = "/logo-madrasah.png";
        }
      }}
      className={`rounded-full object-contain shrink-0 ${className}`}
    />
  );
}
