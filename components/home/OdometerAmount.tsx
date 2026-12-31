"use client";

import type { CSSProperties } from "react";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const LINE_HEIGHT_EM = 1.15;

/**
 * Odometer-style rolling currency display (e.g. ₦12,500.00).
 * Always renders the exact target value at rest (SSR and prefers-reduced-motion: reduce),
 * and rolls each digit vertically into place on mount or value change when motion is permitted.
 */
export function OdometerAmount({
  amount,
  className = "",
  decimals = 2,
  prefix = "₦",
}: {
  amount: number;
  className?: string;
  decimals?: number;
  prefix?: string;
}) {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = `${prefix}${safeAmount.toLocaleString("en-NG", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

  let digitRank = 0;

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
              <span key={`sep-${idx}-${char}`} className="inline-block">
                {char}
              </span>
            );
          }

          const target = Number(char);
          const startOffset = (target + 6) % 10;
          // Shrinking per-digit stagger capped under 240ms so longer balances stay snappy.
          const delayMs = Math.min(digitRank * 36, 220);
          digitRank += 1;

          const stripStyle = {
            "--tm-odo-from": `-${startOffset * LINE_HEIGHT_EM}em`,
            "--tm-odo-to": `-${target * LINE_HEIGHT_EM}em`,
            "--tm-odo-delay": `${delayMs}ms`,
          } as CSSProperties;

          return (
            <span
              key={`dig-${idx}`}
              className="relative inline-block h-[1.15em] overflow-hidden align-baseline"
              style={{ width: "0.62em" }}
            >
              <span
                className="tm-odometer-strip flex flex-col items-center leading-[1.15em]"
                style={stripStyle}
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
