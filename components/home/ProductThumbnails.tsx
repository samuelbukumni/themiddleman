"use client";

import Image from "next/image";
import type { DemoProduct } from "./homeData";

/**
 * High-craft thumbnails matching the 4 reference Trending Products cards,
 * plus a refined fallback thumbnail for live database listings.
 */
export function ProductThumbnail({ product }: { product: DemoProduct }) {
  if (product.thumbnailType === "cloud") {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-[15px] bg-[#16202C]">
        {/* Subtle dark cyber grid & cyan radial glow */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.18) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(56,189,248,0.24) 0%, rgba(22,32,44,0.88) 68%)",
          }}
        />
        <div className="relative flex h-full w-full items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="h-[58%] w-[58%] drop-shadow-[0_0_14px_rgba(56,189,248,0.55)] transition-transform duration-300 motion-safe:group-hover:scale-105 motion-reduce:transition-none"
            aria-hidden="true"
          >
            <path
              d="M20.5 46h24.5a11 11 0 0 0 1.4-21.9A14.5 14.5 0 0 0 18.6 21.5a9.8 9.8 0 0 0-8.6 9.7c0 5.4 4.3 9.8 9.7 9.8"
              stroke="#4CC9F0"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0 2)"
            />
            <path
              d="M19.8 48h25.2a11 11 0 0 0 1.4-21.9A14.5 14.5 0 0 0 18.6 23.5a9.8 9.8 0 0 0 1.2 24.5Z"
              fill="rgba(76,201,240,0.08)"
              stroke="#67E8F9"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (product.thumbnailType === "design-pro") {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-[15px] bg-[#1F1A17]">
        {/* Glowing ember sunset wave at bottom */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 90% 55% at 50% 98%, #F97316 0%, #B4410D 42%, #241D1A 78%, #1C1917 100%)",
          }}
        />
        <svg
          viewBox="0 0 200 180"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[56%] w-full opacity-75"
          aria-hidden="true"
        >
          <path
            d="M0 95 Q55 45 110 78 T200 58 L200 180 L0 180 Z"
            fill="url(#pro-dune)"
          />
          <defs>
            <linearGradient id="pro-dune" x1="0" y1="40" x2="180" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF7A1A" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#7C2D12" stopOpacity="0.95" />
            </linearGradient>
          </defs>
        </svg>

        {/* Centered floating glossy dark Pro tile */}
        <div className="relative flex h-full w-full items-center justify-center">
          <div className="flex h-[60%] w-[56%] flex-col items-center justify-center rounded-[14px] border border-white/15 bg-[#1B1D22]/92 shadow-[0_14px_28px_rgba(0,0,0,0.45)] backdrop-blur-sm transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:scale-[1.03] motion-reduce:transition-none">
            {/* Orange crown icon */}
            <svg viewBox="0 0 28 22" fill="none" className="mb-1 h-4 w-5" aria-hidden="true">
              <path
                d="M3 17.5L5.2 6.8l5.3 4.8L14 4.5l3.5 7.1 5.3-4.8L25 17.5H3Z"
                fill="#FF8C24"
              />
              <rect x="4" y="18.8" width="20" height="2" rx="1" fill="#FFB347" />
            </svg>
            <span className="text-[20px] font-extrabold leading-none tracking-tight text-white">
              Pro
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (product.thumbnailType === "web-dev") {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-[15px] bg-[#D9E1EE]">
        <Image
          src="/home/web-dev-course.jpg"
          alt="Web Dev Course studio laptop preview"
          fill
          sizes="(max-width: 768px) 45vw, 210px"
          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
    );
  }

  if (product.thumbnailType === "dev-tools") {
    return (
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[15px]"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, #1D303F 0%, #111D28 70%, #0C151E 100%)",
        }}
      >
        <svg
          viewBox="0 0 80 60"
          fill="none"
          className="h-[52%] w-[64%] transition-transform duration-300 motion-safe:group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          <path
            d="M31 15 16 30l15 15"
            stroke="#8FD6E8"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M49 15 64 30 49 45"
            stroke="#8FD6E8"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  // Live Supabase gig fallback visual (crisp warm editorial card)
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[15px] p-3.5 text-white"
      style={{
        background:
          "linear-gradient(135deg, #1E242E 0%, #2C2520 60%, #7C3411 100%)",
      }}
    >
      <span className="w-fit rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFD8BA]">
        {product.category}
      </span>
      <div>
        <div className="h-1.5 w-14 rounded-full bg-[#FF6A00]" />
        <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-white/90">
          {product.title}
        </p>
      </div>
    </div>
  );
}
