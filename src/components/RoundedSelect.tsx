"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

export default function RoundedSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih...",
  disabled = false,
  searchable,
  searchPlaceholder = "Cari...",
  className = "",
  buttonClassName = "",
  ariaLabel,
  size = "md",
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  buttonClassName?: string;
  ariaLabel?: string;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUp: boolean;
  }>({ top: 0, left: 0, width: 200, maxHeight: 260, openUp: false });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const activeOptionRef = useRef<HTMLButtonElement | null>(null);

  const isSearchable = searchable ?? options.length >= 12;

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.hint || "").toLowerCase().includes(q)
    );
  }, [options, query]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 10;
    const gap = 6;
    const spaceBelow = vh - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const desiredHeight = Math.min(280, Math.max(110, options.length * 40 + (isSearchable ? 52 : 14)));
    const openUp = spaceBelow < Math.min(desiredHeight, 210) && spaceAbove > spaceBelow;
    const availHeight = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(288, availHeight));

    const minMenuWidth = Math.min(vw - margin * 2, Math.max(rect.width, 168));
    const maxMenuWidth = vw - margin * 2;
    const width = Math.min(maxMenuWidth, minMenuWidth);
    let left = rect.left;
    if (left + width > vw - margin) {
      left = Math.max(margin, vw - margin - width);
    }
    if (left < margin) left = margin;

    const top = openUp ? rect.top - gap : rect.bottom + gap;
    setCoords({ top, left, width, maxHeight, openUp });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const rafId = requestAnimationFrame(() => {
      activeOptionRef.current?.scrollIntoView({ block: "nearest" });
    });

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const defaultPad = size === "sm" ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-sm";

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        className={`w-full flex items-center justify-between gap-2 rounded-2xl border bg-white text-left transition outline-none ${
          disabled
            ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
            : open
            ? "border-[#0F5132] ring-4 ring-[#0F5132]/10 shadow-sm cursor-pointer"
            : "border-slate-200 hover:border-[#0F5132]/60 shadow-[0_1px_2px_rgba(15,23,42,0.03)] cursor-pointer"
        } ${buttonClassName || defaultPad}`}
      >
        <span className={`truncate ${selectedOption ? "font-bold text-slate-800" : "font-medium text-slate-400"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke={open ? "#0F5132" : "#0F4C5C"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              top: coords.openUp ? undefined : `${coords.top}px`,
              bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : undefined,
            }}
            className="no-print z-[140] bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-1.5 flex flex-col overflow-hidden animate-modal-pop"
          >
            {isSearchable && (
              <div className="p-1 pb-1.5 border-b border-slate-100 shrink-0">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-[#0F5132] focus:bg-white transition"
                />
              </div>
            )}
            <div className="overflow-y-auto overscroll-contain space-y-0.5 pt-1 pr-0.5">
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-3 text-center text-xs text-slate-400">
                  Tidak ditemukan pilihan.
                </p>
              ) : (
                filteredOptions.map((opt) => {
                  const selected = opt.value === value;
                  return (
                    <button
                      key={opt.value + "::" + opt.label}
                      ref={selected ? activeOptionRef : null}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs sm:text-[13px] flex items-center justify-between gap-2 transition ${
                        selected
                          ? "bg-[#0F5132] text-white font-bold shadow-sm"
                          : "text-slate-700 font-semibold hover:bg-emerald-50 hover:text-[#0F5132]"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {selected ? (
                        <span className="text-[#E6C768] font-extrabold text-xs shrink-0">✓</span>
                      ) : opt.hint ? (
                        <span className="text-[10px] text-slate-400 font-medium shrink-0">{opt.hint}</span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
