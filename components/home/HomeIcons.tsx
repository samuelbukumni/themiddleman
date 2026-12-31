"use client";

import React, { useId } from "react";

/**
 * Brand M bag-arch icon matching the warm orange reference mark.
 * Uses useId() so multiple mounted instances (including hidden responsive ones)
 * never collide on SVG gradient IDs.
 */
export function MiddlemanMark({ className = "h-9 w-9" }: { className?: string }) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7E1D" />
          <stop offset="55%" stopColor="#FF6400" />
          <stop offset="100%" stopColor="#EA4B00" />
        </linearGradient>
      </defs>
      {/* Curved shopping-bag arch handle */}
      <path
        d="M17.5 18.5C17.5 12.2 20.4 8.5 24 8.5C27.6 8.5 30.5 12.2 30.5 18.5"
        stroke={`url(#${gradId})`}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      {/* Stylized bold rounded M body */}
      <path
        d="M7.2 37.5L10.4 18.5C11.1 14.3 15.8 12.7 18.9 15.6L24 20.4L29.1 15.6C32.2 12.7 36.9 14.3 37.6 18.5L40.8 37.5C41.2 40.1 39.2 42.4 36.6 42.4H34.2C32.3 42.4 30.7 41 30.4 39.1L29 29.8L25.6 33.4C24.7 34.4 23.3 34.4 22.4 33.4L19 29.8L17.6 39.1C17.3 41 15.7 42.4 13.8 42.4H11.4C8.8 42.4 6.8 40.1 7.2 37.5Z"
        fill={`url(#${gradId})`}
      />
      {/* Inner clasp accents */}
      <circle cx="15.8" cy="21.4" r="2.1" fill="#FFF4EA" />
      <circle cx="32.2" cy="21.4" r="2.1" fill="#FFF4EA" />
    </svg>
  );
}

/**
 * Dual-layer hover/focus icon swapper: slides primary icon out and secondary in.
 * Pass `hoverIcon` to swap to a distinct icon, or omit to loop the same icon.
 */
export function IconSwap({
  children,
  hoverIcon,
  className = "",
  direction = "right",
}: {
  children: React.ReactNode;
  hoverIcon?: React.ReactNode;
  className?: string;
  direction?: "right" | "up";
}) {
  return (
    <span
      className={`tm-icon-swap ${direction === "up" ? "tm-icon-swap-up" : "tm-icon-swap-right"} ${className}`}
      aria-hidden="true"
    >
      <span className="tm-icon-swap-a">{children}</span>
      <span className="tm-icon-swap-b">{hoverIcon ?? children}</span>
    </span>
  );
}

/**
 * Ring-to-checkbox completion toggle button (used for product cart shortlist & notification check).
 * Keeps both icon layers mounted so toggling in either direction is smooth and interrupt-safe.
 */
export function RingToCheckButton({
  checked,
  onClick,
  ariaLabel,
  size = "md",
  idleIcon,
  className = "",
}: {
  checked: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  idleIcon?: React.ReactNode;
  className?: string;
}) {
  const dims = size === "sm" ? "h-7 w-7" : "h-[34px] w-[34px]";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={checked}
      className={`tm-press-icon relative inline-flex shrink-0 items-center justify-center rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-1 ${dims} ${
        checked
          ? "border-[#16A34A] bg-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)]"
          : "border-[#EADAC9] bg-[#FDF5ED] text-[#352E28] hover:border-[#FF6A00]/45 hover:bg-white hover:text-[#FF6A00]"
      } ${className}`}
    >
      <svg
        viewBox="0 0 36 36"
        className={`pointer-events-none absolute inset-0 h-full w-full ${checked ? "tm-ring-done" : "tm-ring-idle"}`}
        aria-hidden="true"
      >
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          stroke={checked ? "rgba(255,255,255,0.45)" : "transparent"}
          strokeWidth="2"
          strokeDasharray="100.5"
          strokeDashoffset={checked ? "0" : "100.5"}
          className="tm-ring-stroke"
        />
      </svg>

      <span
        className="tm-toggle-layer tm-toggle-layer-checked z-10"
        data-active={checked ? "true" : "false"}
        aria-hidden="true"
      >
        <svg
          width={size === "sm" ? "13" : "15"}
          height={size === "sm" ? "13" : "15"}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 13l4 4L19 7" className={checked ? "tm-check-path" : ""} />
        </svg>
      </span>

      <span
        className="tm-toggle-layer tm-toggle-layer-idle z-10"
        data-active={checked ? "false" : "true"}
        aria-hidden="true"
      >
        {idleIcon ?? <CartOutlineIcon className="h-4 w-4" />}
      </span>
    </button>
  );
}

export function HomeFilledIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.3 2.5a1.1 1.1 0 0 1 1.4 0l8.3 7.1a1.1 1.1 0 0 1 .4.85V19.6A2.4 2.4 0 0 1 19 22h-4.2a1 1 0 0 1-1-1v-4.6a1.8 1.8 0 0 0-3.6 0V21a1 1 0 0 1-1 1H5a2.4 2.4 0 0 1-2.4-2.4v-9.15a1.1 1.1 0 0 1 .4-.85l8.3-7.1Z" />
    </svg>
  );
}

export function GridIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </svg>
  );
}

export function BagIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6.5 8.5h11l1 11.2a2 2 0 0 1-2 2.2h-9a2 2 0 0 1-2-2.2l1-11.2Z" />
      <path d="M9 8.5V6.8a3 3 0 0 1 6 0v1.7" />
    </svg>
  );
}

export function WalletIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="14" rx="3" />
      <path d="M3 10h18" />
      <path d="M15.5 14.5h2.5" />
    </svg>
  );
}

export function WalletFilledIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M5.5 4.5h12A2.5 2.5 0 0 1 20 7v1.5h.5A1.5 1.5 0 0 1 22 10v7.5A2.5 2.5 0 0 1 19.5 20h-14A3 3 0 0 1 2.5 17V7.5a3 3 0 0 1 3-3Zm0 2a1 1 0 0 0 0 2H18V7a.5.5 0 0 0-.5-.5h-12ZM17 13a1.25 1.25 0 1 0 0 2.5h2.5V13H17Z" />
    </svg>
  );
}

export function BellIcon({ className = "h-[19px] w-[19px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9Z" />
      <path d="M10 19.5a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

export function DotsIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="5.5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="18.5" cy="12" r="1.75" />
    </svg>
  );
}

export function SearchIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ArrowUpIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </svg>
  );
}

export function PlusIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CartOutlineIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="9.2" cy="19.5" r="1.4" />
      <circle cx="17.5" cy="19.5" r="1.4" />
      <path d="M2.5 4h2.8l2.1 10.6a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2l1.4-6.9H6.2" />
    </svg>
  );
}

export function LockIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8.5 11V8a3.5 3.5 0 1 1 7 0v3" />
      <circle cx="12" cy="16" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function GrowthChartIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 19h16" />
      <path d="M6.5 19v-4.5" />
      <path d="M11.5 19v-7.5" />
      <path d="M16.5 19V8.5" />
      <path d="m6 11.5 4.2-3.5 3.3 1.8 4.8-4.8" />
      <path d="M15.3 5h3v3" />
    </svg>
  );
}

export function BoltIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.4 2.3a.8.8 0 0 0-1.45-.36L5.1 12.2a.8.8 0 0 0 .66 1.25h4.85l-1.1 8.25a.8.8 0 0 0 1.46.55l7.9-10.7a.8.8 0 0 0-.64-1.28h-4.78l-.05-7.97Z" />
    </svg>
  );
}

export function FlameIcon({ className = "h-5 w-5" }: { className?: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.5 2.5c.8 3.1-1.3 5-2.6 6.6-1.4 1.7-2.4 3.4-2.4 5.7 0 3.2 2.5 5.7 5.6 5.7 3.2 0 5.9-2.6 5.9-6 0-3.1-1.9-5.8-4-7.9-.2 1.6-1.1 2.6-2 3.1.5-2.5.4-5.2-.5-7.2Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M13 18.8c1.4 0 2.5-1.1 2.5-2.5 0-1.4-1-2.5-2.2-3.4-.3 1-.9 1.6-1.6 2-.6.4-1.2 1-1.2 1.8 0 1.2 1.1 2.1 2.5 2.1Z"
        fill="#FFE0B8"
      />
      <defs>
        <linearGradient id={gradId} x1="12" y1="2.5" x2="12" y2="20.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A2B" />
          <stop offset="100%" stopColor="#FF5500" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TagFilledIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.6 3.3A2 2 0 0 1 13 2.7h5.8a2.5 2.5 0 0 1 2.5 2.5V11a2 2 0 0 1-.6 1.4l-8.1 8.1a2.3 2.3 0 0 1-3.3 0l-5.8-5.8a2.3 2.3 0 0 1 0-3.3l8.1-8.1Zm4.9 4.2a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
    </svg>
  );
}

export function ShieldCheckIcon({ className = "h-8 w-8" }: { className?: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 3.2L6.2 7.2v7.6c0 6.6 4.1 11.7 9.8 14 5.7-2.3 9.8-7.4 9.8-14V7.2L16 3.2Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="m11.5 16.2 3 3 6.2-6.5"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id={gradId} x1="16" y1="3" x2="16" y2="28.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D375" />
          <stop offset="100%" stopColor="#169D52" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function RocketIcon({ className = "h-10 w-10" }: { className?: string }) {
  const bodyId = useId();
  const tipId = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyId} x1="18" y1="12" x2="36" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#FFE1C8" />
          <stop offset="100%" stopColor="#FF914D" />
        </linearGradient>
        <linearGradient id={tipId} x1="29" y1="7" x2="40" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B1A" />
          <stop offset="100%" stopColor="#E64012" />
        </linearGradient>
      </defs>
      <path d="M12.5 35.5c-.5-3.2 1.2-5.7 3.8-6.4-.5 2.7 1.3 4.3 3.9 3.8-.7 2.6-3.2 4.3-6.4 3.8-.7-.1-1.2-.5-1.3-1.2Z" fill="#FF6B00" />
      <path d="M14.2 33.8c-.2-1.7.7-3 2.2-3.4-.3 1.4.7 2.3 2.1 2-.4 1.4-1.7 2.4-3.4 2.1-.5-.1-.8-.3-.9-.7Z" fill="#FFD166" />
      <path d="M19.5 22.5 13 24l3.5 4.2 4.2-2.2-1.2-3.5Z" fill="#EB4B19" />
      <path d="M25.5 28.5 24 35l-4.2-3.5 2.2-4.2 3.5 1.2Z" fill="#EB4B19" />
      <path
        d="M39.5 8.5c-6.8.2-13.2 3.2-18 8.3l-5 5.4 9.3 9.3 5.4-5c5.1-4.8 8.1-11.2 8.3-18Z"
        fill={`url(#${bodyId})`}
        stroke="#E65218"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M39.5 8.5c-3 .1-6 .8-8.7 2l6.7 6.7c1.2-2.7 1.9-5.7 2-8.7Z" fill={`url(#${tipId})`} />
      <circle cx="28.2" cy="19.8" r="3.4" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.8" />
    </svg>
  );
}

export function CategoryIcon({
  kind,
  className = "h-[22px] w-[22px]",
}: {
  kind: "software" | "courses" | "services" | "tech" | "business" | "more";
  className?: string;
}) {
  switch (kind) {
    case "software":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="4" width="18" height="12.5" rx="2.2" fill="#E6F0FB" stroke="#2D3748" strokeWidth="1.7" />
          <path d="M8.5 20h7M12 16.5V20" stroke="#2D3748" strokeWidth="1.7" strokeLinecap="round" />
          <rect x="6" y="7" width="12" height="6.5" rx="1" fill="#3B82F6" fillOpacity="0.22" />
        </svg>
      );
    case "courses":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4.5 2.8 9.2 12 13.8l9.2-4.6L12 4.5Z" fill="#2A2D34" />
          <path d="M6.5 11.4v4.4c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.4" stroke="#2A2D34" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M20 10.2v5.3" stroke="#2A2D34" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "services":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="7.5" width="16" height="12.5" rx="2.6" fill="#2B2F36" />
          <path d="M9 7.5V6a3 3 0 0 1 6 0v1.5" stroke="#2B2F36" strokeWidth="2" strokeLinecap="round" />
          <rect x="9.8" y="11.5" width="4.4" height="2.4" rx="1" fill="#FFF7F0" />
        </svg>
      );
    case "tech":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3.8 9.8a12.2 12.2 0 0 1 16.4 0" stroke="#38BDF8" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M7.2 13.4a7.4 7.4 0 0 1 9.6 0" stroke="#0284C7" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="17.5" r="2" fill="#0369A1" />
        </svg>
      );
    case "business":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#23272E]`} aria-hidden="true">
          <rect x="4" y="13" width="3.4" height="7" rx="1" />
          <rect x="10.3" y="9" width="3.4" height="11" rx="1" />
          <rect x="16.6" y="4.5" width="3.4" height="15.5" rx="1" />
        </svg>
      );
    case "more":
      return <DotsIcon className={`${className} text-[#23272E]`} />;
  }
}

export function ChevronRightIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
