"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRightIcon,
  CategoryIcon,
  IconSwap,
  RingToCheckButton,
  SearchIcon,
} from "./HomeIcons";
import {
  formatNairaWhole,
  MARKETPLACE_CATEGORIES,
  MORE_MENU_LINKS,
  type DemoProduct,
  type NotificationItem,
} from "./homeData";

export function CommandPaletteModal({
  open,
  onClose,
  products,
  initialQuery = "",
}: {
  open: boolean;
  onClose: () => void;
  products: DemoProduct[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedProducts = products.filter(
    (p) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.ariaTitle.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
  );
  const matchedCategories = MARKETPLACE_CATEGORIES.filter(
    (c) => !q || c.label.toLowerCase().includes(q)
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onClose();
    router.push(query.trim() ? `/marketplace?q=${encodeURIComponent(query.trim())}` : "/marketplace");
  }

  return (
    <div
      className="tm-overlay-backdrop fixed inset-0 z-50 flex items-start justify-center bg-[#1A1410]/45 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search The Middleman"
      onClick={onClose}
    >
      <div
        className="tm-overlay-panel w-full max-w-xl overflow-hidden rounded-[22px] border border-white/80 bg-[#FFFBF7] shadow-[0_32px_80px_rgba(32,19,8,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-[#EFE3D7] px-4 py-3.5">
          <SearchIcon className="h-5 w-5 shrink-0 text-[#7A6F66]" />
          <input
            ref={inputRef}
            id="command-palette-search"
            name="command-q"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, sellers, categories, or routes..."
            className="w-full bg-transparent text-sm text-[#1A1816] placeholder-[#8A7F76] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="tm-squash rounded-md bg-[#F2E5D9] px-2 py-1 text-[11px] font-semibold text-[#5E544C] hover:bg-[#E8D7C8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            ESC
          </button>
        </form>

        <div className="max-h-[65vh] overflow-y-auto p-3">
          {matchedProducts.length > 0 && (
            <div className="mb-3">
              <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C7F74]">
                Products
              </p>
              <div className="space-y-1">
                {matchedProducts.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-[#FDEEE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                  >
                    <div>
                      <p className="font-semibold text-[#1A1816]">{item.ariaTitle}</p>
                      <p className="text-xs text-[#736960]">
                        {item.category}
                        {item.isDemo ? " · Seeded preview" : ""}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-[#FF6A00]">
                      {formatNairaWhole(item.priceNgn)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {matchedCategories.length > 0 && (
            <div className="mb-3">
              <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C7F74]">
                Categories
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {matchedCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    onClick={onClose}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#2A2420] transition-colors hover:bg-[#FDEEE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                  >
                    <CategoryIcon kind={cat.icon} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{cat.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C7F74]">
              Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: "Create Listing", href: "/gigs/new" },
                { label: "Browse Marketplace", href: "/marketplace" },
                { label: "My Orders", href: "/orders" },
                { label: "Wallet & Escrow", href: "/payments" },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  onClick={onClose}
                  className="group flex items-center justify-between rounded-xl border border-[#F0E3D6] bg-white px-3 py-2 text-xs font-semibold text-[#1E1B18] transition-colors hover:border-[#FF6A00]/40 hover:text-[#FF6A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                >
                  <span>{action.label}</span>
                  <IconSwap>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </IconSwap>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NotificationsPopover({
  open,
  onClose,
  items,
  readIds,
  onToggleRead,
  liveUnreadCount,
}: {
  open: boolean;
  onClose: () => void;
  items: NotificationItem[];
  readIds: Record<string, boolean>;
  onToggleRead: (id: string) => void;
  liveUnreadCount: number | null;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="tm-overlay-backdrop fixed inset-0 z-50 flex items-start justify-end bg-black/15 p-4 pt-20 sm:pr-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div
        className="tm-overlay-panel w-full max-w-sm overflow-hidden rounded-[22px] border border-white/85 bg-[#FFFBF7]/98 shadow-[0_24px_60px_rgba(40,22,10,0.22)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFE3D7] px-4 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-[#1A1816]">Notifications</h2>
            <p className="text-[11px] text-[#7A6F66]">
              {liveUnreadCount !== null
                ? `${liveUnreadCount} unread message thread${liveUnreadCount === 1 ? "" : "s"}`
                : "Seeded activity preview · Sign in for live alerts"}
            </p>
          </div>
          <Link
            href="/messages"
            onClick={onClose}
            className="rounded-md px-1.5 py-0.5 text-xs font-semibold text-[#FF6A00] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            Open Inbox
          </Link>
        </div>

        <div className="divide-y divide-[#F3E8DD]">
          {items.map((item) => {
            const isRead = Boolean(readIds[item.id]);
            return (
              <div
                key={item.id}
                className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                  isRead ? "bg-[#FAF4EE]/60 opacity-75" : "hover:bg-[#FDF3E8]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                  >
                    <p className="text-xs font-semibold text-[#1A1816]">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[#685E56]">{item.body}</p>
                    <span className="mt-1 inline-block text-[10.5px] font-medium text-[#9A8C80]">
                      {item.time}
                      {item.isDemo ? " · Demo" : ""}
                    </span>
                  </Link>
                </div>
                <RingToCheckButton
                  size="sm"
                  checked={isRead}
                  onClick={() => onToggleRead(item.id)}
                  ariaLabel={isRead ? `Mark "${item.title}" unread` : `Mark "${item.title}" read`}
                  idleIcon={
                    <span className="h-2 w-2 rounded-full bg-[#FF6A00]" />
                  }
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MoreMenuPopover({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="tm-overlay-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/20 p-4 backdrop-blur-[2px] md:items-center md:justify-start md:pl-[258px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="More navigation links"
    >
      <div
        className="tm-overlay-panel w-full max-w-xs overflow-hidden rounded-[22px] border border-white/85 bg-[#FFFBF7] p-2 shadow-[0_24px_60px_rgba(32,18,8,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3 py-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C7F74]">More on Middleman</p>
          <button
            type="button"
            onClick={onClose}
            className="tm-squash rounded-lg px-2 py-0.5 text-xs font-semibold text-[#6F655C] hover:bg-[#F3E6DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            Close
          </button>
        </div>
        <div className="space-y-0.5">
          {MORE_MENU_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className="group flex items-center justify-between rounded-xl px-3 py-2.5 transition-colors hover:bg-[#FDEEE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
            >
              <div>
                <p className="text-[13px] font-semibold text-[#1A1816]">{item.label}</p>
                <p className="text-[11px] text-[#7A6F66]">{item.hint}</p>
              </div>
              <IconSwap className="text-[#8E8176] group-hover:text-[#FF6A00]">
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </IconSwap>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
