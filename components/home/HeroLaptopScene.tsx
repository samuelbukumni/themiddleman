"use client";

import { useId } from "react";
import { CartOutlineIcon, GrowthChartIcon, LockIcon, MiddlemanMark } from "./HomeIcons";

/**
 * Hero right-hand visual: sleek 3/4 angled silver laptop displaying The Middleman
 * orange M mark on a warm cream screen, surrounded by 3 floating frosted-glass chips.
 */
export function HeroLaptopScene({ slideIndex = 0 }: { slideIndex?: number }) {
  const uid = useId();
  const shadowId = `${uid}-shadow`;
  const lidId = `${uid}-lid`;
  const screenId = `${uid}-screen`;
  const deckTopId = `${uid}-deck-top`;
  const deckFrontId = `${uid}-deck-front`;

  return (
    <div className="relative h-full w-full select-none" aria-hidden="true">
      {/* Subtle sweeping warm apricot wave arcs inside hero right half */}
      <div
        className="pointer-events-none absolute -right-10 -top-14 h-72 w-72 rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle at 40% 40%, rgba(255, 206, 155, 0.55) 0%, rgba(255, 146, 60, 0.25) 52%, transparent 72%)",
        }}
      />
      <div
        className="pointer-events-none absolute -bottom-16 right-4 h-60 w-60 rounded-full border border-white/25"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(255, 155, 70, 0.36) 0%, transparent 70%)",
        }}
      />

      {/* Floating frosted-glass icon chip: Cart (top-left of laptop) */}
      <div className="tm-float-chip-1 absolute left-[4%] top-[6%] z-20 flex h-[50px] w-[50px] items-center justify-center rounded-[15px] border border-white/65 bg-white/30 text-[#1D1B19] shadow-[0_12px_26px_rgba(190,95,28,0.16)] backdrop-blur-md">
        <CartOutlineIcon className="h-[22px] w-[22px]" />
      </div>

      {/* Floating frosted-glass icon chip: Growth Chart (bottom-left of laptop) */}
      <div className="tm-float-chip-2 absolute bottom-[17%] left-[2%] z-20 flex h-[42px] w-[42px] items-center justify-center rounded-[13px] border border-white/60 bg-white/28 text-[#1D1B19] shadow-[0_10px_22px_rgba(190,95,28,0.15)] backdrop-blur-md">
        <GrowthChartIcon className="h-[19px] w-[19px]" />
      </div>

      {/* Floating frosted-glass icon chip: Lock (right of laptop) */}
      <div className="tm-float-chip-3 absolute right-[1%] top-[43%] z-20 flex h-[46px] w-[46px] items-center justify-center rounded-[14px] border border-white/55 bg-white/24 text-[#1D1B19] shadow-[0_12px_24px_rgba(165,78,18,0.18)] backdrop-blur-md">
        <LockIcon className="h-[20px] w-[20px]" />
      </div>

      {/* 3/4 Perspective Laptop Assembly */}
      <div
        className="relative mx-auto flex h-full w-full items-center justify-center pt-2 pr-4"
        style={{
          transform:
            slideIndex === 1
              ? "translateY(-2px) scale(1.015)"
              : slideIndex === 2
              ? "translateY(-3px) rotate(-0.6deg)"
              : "translateY(0)",
          transition: "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div className="relative w-full max-w-[395px]">
          <svg
            viewBox="0 0 430 265"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-full drop-shadow-[0_22px_26px_rgba(115,48,8,0.28)]"
          >
            <defs>
              <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3B1A05" stopOpacity="0.48" />
                <stop offset="65%" stopColor="#5C2A0B" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#5C2A0B" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={lidId} x1="120" y1="16" x2="380" y2="195" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4F535B" />
                <stop offset="48%" stopColor="#1B1D21" />
                <stop offset="100%" stopColor="#0E1012" />
              </linearGradient>
              <linearGradient id={screenId} x1="145" y1="36" x2="360" y2="195" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF7EF" />
                <stop offset="56%" stopColor="#FDE5D0" />
                <stop offset="100%" stopColor="#F7CEAB" />
              </linearGradient>
              <linearGradient id={deckTopId} x1="30" y1="196" x2="352" y2="228" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#DCE0E6" />
                <stop offset="45%" stopColor="#B9BDC5" />
                <stop offset="100%" stopColor="#8E929B" />
              </linearGradient>
              <linearGradient id={deckFrontId} x1="16" y1="215" x2="348" y2="232" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A6AAB2" />
                <stop offset="38%" stopColor="#E6E8EC" />
                <stop offset="72%" stopColor="#7A7E87" />
                <stop offset="100%" stopColor="#35383E" />
              </linearGradient>
            </defs>

            {/* Soft cast shadow underneath chassis */}
            <ellipse cx="196" cy="233" rx="176" ry="18" fill={`url(#${shadowId})`} />

            {/* Screen lid outer frame */}
            <path
              d="M152 28 L358 8 C365.5 7.2 371.2 13 370.2 20.5 L342 188 C341.2 193.2 337 197.2 331.6 197.8 L138 206.5 C132.4 206.8 128 201.8 128.8 196.2 L143 37 C143.5 32.3 147.2 28.5 152 28 Z"
              fill={`url(#${lidId})`}
            />

            {/* Inner glossy black bezel */}
            <path
              d="M155 32.5 L355 13 C360.2 12.5 364.4 16.8 363.6 22.1 L337.5 185 C336.9 189.2 333.5 192.2 329.3 192.6 L141.8 201 C137.6 201.2 134.4 197.6 135 193.4 L148.8 39.2 C149.2 35.6 151.8 32.9 155 32.5 Z"
              fill="#121417"
            />

            {/* Active Display Panel */}
            <path
              d="M160 40.5 L351 22 C354.2 21.7 356.7 24.3 356.2 27.5 L332 178.5 C331.6 181.2 329.4 183.2 326.7 183.4 L147.5 191 C144.8 191.1 142.7 188.8 143.1 186.1 L155.6 45.2 C155.8 42.6 157.6 40.7 160 40.5 Z"
              fill={`url(#${screenId})`}
            />

            {/* Subtle glass card panel inside display */}
            <path
              d="M178 66 L334 51 C337.6 50.6 340.5 53.7 340 57.3 L324 159.5 C323.6 162.3 321.3 164.5 318.5 164.7 L166.5 171.5 C163.2 171.7 160.6 168.8 161 165.5 L172.8 71.2 C173.1 68.4 175.3 66.3 178 66 Z"
              fill="rgba(255,255,255,0.48)"
              stroke="rgba(255,255,255,0.74)"
              strokeWidth="1"
            />

            {/* Subtle top webcam dot */}
            <circle cx="255" cy="27" r="1.9" fill="#2F333B" />

            {/* Hinge shadow groove */}
            <path d="M138 201.5 L334 192.5 L328 199.5 L134 207.8 Z" fill="#17191D" />

            {/* Keyboard Base Top Surface */}
            <path
              d="M134 204.5 L338 195 L351 203.5 L188 229.5 C180.5 230.6 172 230.8 163.5 229.8 L20 215.5 C13.5 214.8 12.5 210.8 19 210 L134 204.5 Z"
              fill={`url(#${deckTopId})`}
            />

            {/* Recessed dark keyboard keybed */}
            <path
              d="M137 207 L302 199.2 L278 210 L98 216 Z"
              fill="#2B2E34"
              fillOpacity="0.74"
            />
            <path d="M126 209.6 L293 202" stroke="#858991" strokeOpacity="0.35" strokeWidth="0.9" />
            <path d="M114 212.8 L285 205.6" stroke="#858991" strokeOpacity="0.35" strokeWidth="0.9" />

            {/* Trackpad recess */}
            <path
              d="M128 218.2 L195 215.4 L182 221.8 L113 223.4 Z"
              fill="#C3C7CF"
              stroke="#90949D"
              strokeWidth="0.7"
            />

            {/* Front metallic wedge lip */}
            <path
              d="M15 212.8 L164 228.5 C172.5 229.4 181 229.4 189.5 228.2 L351 203 L350 208.2 C349.5 210 347.8 211.4 345.7 211.8 L189.5 236 C181 237.2 172.5 237.3 164 236.4 L19 220.2 C16 219.8 14.5 217 15 212.8 Z"
              fill={`url(#${deckFrontId})`}
            />

            {/* Right side ports */}
            <ellipse cx="316" cy="213" rx="3.4" ry="1.2" fill="#2A2D33" />
            <ellipse cx="304" cy="215" rx="3.4" ry="1.2" fill="#2A2D33" />

            {/* Specular screen sheen */}
            <path
              d="M258 31 L351 22 C354.2 21.7 356.7 24.3 356.2 27.5 L342 118 L258 31 Z"
              fill="rgba(255,255,255,0.16)"
            />
          </svg>

          {/* Centered crisp Middleman M logo overlaid cleanly on the laptop screen */}
          <div
            className="pointer-events-none absolute"
            style={{
              left: "58.2%",
              top: "41.5%",
              transform: "translate(-50%, -50%) perspective(420px) rotateY(-12deg) skewY(-4.5deg)",
            }}
          >
            <MiddlemanMark className="h-[54px] w-[54px] drop-shadow-[0_6px_12px_rgba(242,100,25,0.28)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
