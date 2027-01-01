"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import FadeIn from "@/components/motion/FadeIn";

const CATEGORIES = [
  { value: "development", label: "Development", blurb: "Websites, apps, APIs, code" },
  { value: "design", label: "Design", blurb: "UI kits, brand systems, graphics" },
  { value: "marketing", label: "Marketing", blurb: "Campaigns, content, growth" },
  { value: "writing", label: "Writing", blurb: "Copy, documentation, scripts" },
  { value: "ai_assisted", label: "AI-assisted", blurb: "Disclosed AI workflows" },
];

const CATEGORY_STAGGER_MS = [0, 45, 85, 120, 150] as const;

export default function BrowsePage() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/marketplace?q=${encodeURIComponent(q.trim())}` : "/marketplace");
  }

  return (
    <main className="min-h-screen bg-ink text-bone">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 pt-8 pb-10">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-ember">Browse</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">What are you looking for?</h1>

        <form onSubmit={submit} className="mt-6">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products, code, templates, sellers"
            aria-label="Search products, code, templates, sellers"
            className="w-full rounded-full border border-line bg-paper px-5 py-3.5 text-sm text-bone placeholder-slate outline-none transition-colors focus:border-ember focus-visible:ring-2 focus-visible:ring-ember/30"
          />
        </form>

        <p className="mt-8 mb-3 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-slate">Categories</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CATEGORIES.map((c, index) => (
            <FadeIn
              key={c.value}
              delay={CATEGORY_STAGGER_MS[index] ?? 150}
              direction="up"
              duration={360}
            >
              <Link
                href={`/marketplace?category=${c.value}`}
                className="group block rounded-xl border border-line bg-paper p-4 transition-[transform,border-color,box-shadow] duration-200 hover:border-ember/40 hover:shadow-[0_10px_24px_rgba(28,27,24,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.985]"
              >
                <span className="flex items-center justify-between gap-2 font-display text-base font-bold transition-colors group-hover:text-ember">
                  <span>{c.label}</span>
                  <span
                    aria-hidden="true"
                    className="text-sm text-slate transition-[transform,color] duration-200 group-hover:text-ember motion-safe:group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </span>
                <span className="mt-1 block text-xs text-slate">{c.blurb}</span>
              </Link>
            </FadeIn>
          ))}
        </div>

        <Link
          href="/marketplace"
          className="group mt-6 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-ember hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2"
        >
          <span>See everything on the marketplace</span>
          <span
            aria-hidden="true"
            className="inline-block transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
          >
            →
          </span>
        </Link>
      </div>
    </main>
  );
}
