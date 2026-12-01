"use client";

import React from "react";

/** Rotating circular badge inspired by Jamie Windell's vinyl sticker stamps */
export function RotatingStamp({
  label = "CATAT HARIAN • PANTAU REAL-TIME • ",
  variant = "orange",
  className = "",
}: {
  label?: string;
  variant?: "orange" | "yellow";
  className?: string;
}) {
  const fill = variant === "orange" ? "#FC5702" : "#F1E044";
  const textColor = variant === "orange" ? "#FAFAFA" : "#252122";
  const id = variant === "orange" ? "kosStampOrange" : "kosStampYellow";

  return (
    <div
      className={`w-28 h-28 rounded-full border-2 border-[#252122] shadow-[3px_3px_0_#252122] flex items-center justify-center select-none ${className}`}
      style={{ backgroundColor: fill }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full jw-spin-slow">
        <defs>
          <path
            id={id}
            d="M 60, 60 m -41, 0 a 41,41 0 1,1 82,0 a 41,41 0 1,1 -82,0"
          />
        </defs>
        <text
          fill={textColor}
          fontSize="10.2"
          fontWeight="700"
          fontFamily="var(--font-ui)"
          letterSpacing="1.6"
        >
          <textPath href={`#${id}`}>{label}</textPath>
        </text>
      </svg>
      <span
        className="absolute w-3.5 h-3.5 rounded-full bg-[#252122]"
        aria-hidden="true"
      />
    </div>
  );
}

/** Playful yellow+green zine smiley sticker */
export function SmileySticker({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-14 h-14 drop-shadow-[3px_3px_0_#252122] ${className}`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="28" fill="#25D572" stroke="#252122" strokeWidth="3.5" />
      <circle cx="32" cy="32" r="20" fill="#F1E044" stroke="#252122" strokeWidth="2.5" />
      <circle cx="25" cy="27" r="2.8" fill="#252122" />
      <circle cx="39" cy="27" r="2.8" fill="#252122" />
      <path
        d="M22 36c2.5 5 17.5 5 20 0"
        fill="none"
        stroke="#252122"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Dual-tone violet+pink puzzle / sync sticker */
export function SyncSticker({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-14 h-14 drop-shadow-[3px_3px_0_#252122] ${className}`}
      aria-hidden="true"
    >
      <rect x="6" y="6" width="52" height="52" rx="14" fill="#664FF1" stroke="#252122" strokeWidth="3.5" />
      <path
        d="M21 25h17l-4-4m4 4l-4 4M43 39H26l4-4m-4 4l4 4"
        fill="none"
        stroke="#F1E044"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Orange + Sky Blue megaphone / SOS alert sticker */
export function AlertSticker({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-14 h-14 drop-shadow-[3px_3px_0_#252122] ${className}`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="28" fill="#FC5702" stroke="#252122" strokeWidth="3.5" />
      <path
        d="M19 36V28l18-8v24l-18-8zm0 0l4 10h5l-3-10"
        fill="#91CEEF"
        stroke="#252122"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M44 26l5-3m-4 9h6m-7 6l5 3" stroke="#F1E044" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Pink + Yellow sparkle / idea badge */
export function SparkSticker({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-14 h-14 drop-shadow-[3px_3px_0_#252122] ${className}`}
      aria-hidden="true"
    >
      <rect x="6" y="6" width="52" height="52" rx="16" fill="#F380E7" stroke="#252122" strokeWidth="3.5" />
      <path
        d="M32 15l4.2 12.8L49 32l-12.8 4.2L32 49l-4.2-12.8L15 32l12.8-4.2L32 15z"
        fill="#F1E044"
        stroke="#252122"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

