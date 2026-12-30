"use client";

import { useEffect, useState } from "react";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Odometer-style rolling currency display (e.g. ₦12,500.00).
 * Rolls each digit vertically on mount/value change; renders immediately static
 * when prefers-reduced-motion: reduce is active.
 */
export function OdometerAmount({
  amount,
  className = "",
}: {
  amount: number;
  className?: string;
}) {
  const formatted = `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setSettled(true);
      return;
    }

    const frame = requestAnimationFrame(() => {
      setSettled(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [amount]);

  return (
    <span
      className={`inline-flex items-baseline tabular-nums ${className}`}
      aria-label={formatted}
    >
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {formatted.split("").map((char, idx) => {
          const isDigit = char >= "0" && char <= "9";
          if (!isDigit) {
            return (
              <span key={`sep-${idx}`} className="inline-block">
                {char}
              </span>
            );
          }

          const target = Number(char);
          const startOffset = (target + 6) % 10;
          const activeIndex = settled ? target : startOffset;

          return (
            <span
              key={`dig-${idx}`}
              className="relative inline-block h-[1.15em] overflow-hidden align-baseline"
              style={{ width: "0.62em" }}
            >
              <span
                className="tm-odometer-strip flex flex-col items-center leading-[1.15em]"
                style={{
                  transform: `translateY(-${activeIndex * 1.15}em)`,
                  transitionDelay: `${idx * 45}ms`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1.15em] leading-[1.15em]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
