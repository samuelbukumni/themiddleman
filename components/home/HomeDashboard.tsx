"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  ArrowRightIcon,
  ArrowUpIcon,
  BagIcon,
  BellIcon,
  BoltIcon,
  CategoryIcon,
  ChevronRightIcon,
  DotsIcon,
  FlameIcon,
  GridIcon,
  HomeFilledIcon,
  IconSwap,
  LockIcon,
  MiddlemanMark,
  PlusIcon,
  RingToCheckButton,
  RocketIcon,
  SearchIcon,
  ShieldCheckIcon,
  TagFilledIcon,
  WalletFilledIcon,
  WalletIcon,
} from "./HomeIcons";
import { HeroLaptopScene } from "./HeroLaptopScene";
import { OdometerAmount } from "./OdometerAmount";
import { ProductThumbnail } from "./ProductThumbnails";
import {
  CommandPaletteModal,
  MoreMenuPopover,
  NotificationsPopover,
} from "./HomeOverlays";
import {
  formatNairaWhole,
  HERO_SLIDES,
  MARKETPLACE_CATEGORIES,
  SEEDED_NOTIFICATIONS,
  SEEDED_TRENDING_PRODUCTS,
  SEEDED_WALLET,
  type DemoProduct,
} from "./homeData";
import "./home-dashboard.css";

const PRODUCT_STAGGER_MS = [40, 95, 140, 175] as const;

type LiveGigRow = {
  id: string;
  title: string;
  category: string;
  price_ngn: number;
  seller_profiles: { display_name: string } | null;
};

type ConversationUnreadRow = {
  id: string;
  buyer_id: string;
  seller_id: string;
  buyer_last_read_at: string | null;
  seller_last_read_at: string | null;
  messages: { sender_id: string; created_at: string }[] | null;
};

type PaymentAmountRow = {
  amount: number;
  escrow_status: string;
};

function mapLiveCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    development: "Software & Tools",
    design: "Digital Services",
    marketing: "Business Tools",
    writing: "Courses & Learning",
    ai_assisted: "Tech & Dev",
  };
  return labels[category] ?? "Digital Product";
}

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function HomeDashboard() {
  const router = useRouter();
  const bgRibbon1Id = useId();
  const bgRibbon2Id = useId();
  const heroTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Interactive UI states
  const [searchValue, setSearchValue] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroSlideChanged, setHeroSlideChanged] = useState(false);
  const [savedCartIds, setSavedCartIds] = useState<Record<string, boolean>>({});
  const [readNotifIds, setReadNotifIds] = useState<Record<string, boolean>>({});

  function selectHeroSlide(nextIndex: number, focusTab = false) {
    const normalized = (nextIndex + HERO_SLIDES.length) % HERO_SLIDES.length;
    if (normalized !== heroIndex) {
      setHeroSlideChanged(true);
      setHeroIndex(normalized);
    }
    if (focusTab) {
      heroTabRefs.current[normalized]?.focus();
    }
  }

  // Live Supabase data (read-only; gracefully falls back to clearly seeded demo preview)
  const [liveProducts, setLiveProducts] = useState<DemoProduct[] | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "signed_out" | "signed_in">("loading");
  const [liveUser, setLiveUser] = useState<{
    fullName: string;
    handle: string;
    isDemo: false;
  } | null>(null);
  const [liveUnreadCount, setLiveUnreadCount] = useState<number | null>(null);
  const [liveWalletBalance, setLiveWalletBalance] = useState<number | null>(null);

  // Cmd-K / Ctrl-K global shortcut for Command Palette
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Read-only hydration from existing Supabase tables (does not touch auth/payment/escrow logic)
  useEffect(() => {
    let cancelled = false;

    async function hydrateGigs() {
      try {
        const { data: gigsData } = await supabase
          .from("gigs")
          .select("id, title, category, price_ngn, seller_profiles ( display_name )")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(4);

        if (cancelled) return;

        const rows = (gigsData as unknown as LiveGigRow[] | null) ?? [];
        if (rows.length >= 4) {
          setLiveProducts(
            rows.map((row) => ({
              id: row.id,
              title: row.title,
              ariaTitle: row.title,
              priceNgn: Number(row.price_ngn) || 0,
              category: mapLiveCategoryLabel(row.category),
              href: `/gigs/${row.id}`,
              thumbnailType: "live",
              isDemo: false,
              sellerName: row.seller_profiles?.display_name ?? "Verified Seller",
            }))
          );
        }
      } catch {
        // Gracefully remain on seeded catalog when Supabase env vars are not configured
      }
    }

    async function hydrateAuth() {
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (cancelled) return;

        const authUser = authData?.user;
        if (!authUser) {
          setAuthStatus("signed_out");
          return;
        }

        const emailPrefix = (authUser.email ?? "member").split("@")[0];
        const metadataName =
          typeof authUser.user_metadata?.full_name === "string"
            ? authUser.user_metadata.full_name.trim()
            : "";
        setLiveUser({
          fullName: metadataName || emailPrefix,
          handle: `@${emailPrefix.toLowerCase().replace(/[^a-z0-9_]/g, "") || "member"}`,
          isDemo: false,
        });
        setAuthStatus("signed_in");

        const [{ data: userRow }, { data: convData }, { data: payData }] =
          await Promise.all([
            supabase
              .from("users")
              .select("full_name, email")
              .eq("id", authUser.id)
              .single(),
            supabase
              .from("conversations")
              .select(
                "id, buyer_id, seller_id, buyer_last_read_at, seller_last_read_at, messages ( sender_id, created_at )"
              )
              .or(`buyer_id.eq.${authUser.id},seller_id.eq.${authUser.id}`),
            supabase
              .from("payments")
              .select("amount, escrow_status")
              .order("created_at", { ascending: false })
              .limit(30),
          ]);

        if (cancelled) return;

        if (userRow) {
          const rowPrefix = (userRow.email ?? authUser.email ?? "member").split("@")[0];
          setLiveUser({
            fullName: userRow.full_name?.trim() || metadataName || rowPrefix,
            handle: `@${rowPrefix.toLowerCase().replace(/[^a-z0-9_]/g, "") || "member"}`,
            isDemo: false,
          });
        }

        if (Array.isArray(convData)) {
          const unread = (convData as ConversationUnreadRow[]).reduce((total, conv) => {
            const isBuyer = conv.buyer_id === authUser.id;
            const lastReadAt = isBuyer
              ? conv.buyer_last_read_at
              : conv.seller_last_read_at;
            const latestIncoming = (conv.messages ?? [])
              .filter((m) => m.sender_id !== authUser.id)
              .sort(
                (a, b) =>
                  new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              )[0];
            if (!latestIncoming) return total;
            if (!lastReadAt) return total + 1;
            return new Date(latestIncoming.created_at) > new Date(lastReadAt)
              ? total + 1
              : total;
          }, 0);
          setLiveUnreadCount(unread);
        }

        if (Array.isArray(payData) && payData.length > 0) {
          const totalAmount = (payData as PaymentAmountRow[]).reduce(
            (sum, row) => sum + (Number(row.amount) || 0),
            0
          );
          if (totalAmount > 0) {
            setLiveWalletBalance(totalAmount);
          }
        }
      } catch {
        // Gracefully fall back to signed-out panel when Supabase env vars are not configured
        if (!cancelled) {
          setAuthStatus("signed_out");
        }
      }
    }

    void hydrateGigs();
    void hydrateAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  const products = liveProducts ?? SEEDED_TRENDING_PRODUCTS;
  const activeSlide = HERO_SLIDES[heroIndex] ?? HERO_SLIDES[0];

  const unreadDemoCount = useMemo(
    () => SEEDED_NOTIFICATIONS.filter((item) => !readNotifIds[item.id]).length,
    [readNotifIds]
  );

  const badgeCount = liveUnreadCount !== null ? liveUnreadCount : unreadDemoCount;
  const walletAmount = liveWalletBalance !== null ? liveWalletBalance : SEEDED_WALLET.balanceNgn;
  const walletIsDemo = liveWalletBalance === null;
  const savedCount = Object.values(savedCartIds).filter(Boolean).length;

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchValue.trim();
    router.push(trimmed ? `/marketplace?q=${encodeURIComponent(trimmed)}` : "/marketplace");
  }

  function toggleSavedProduct(id: string, e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    setSavedCartIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleNotificationRead(id: string) {
    setReadNotifIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="tm-home-canvas relative min-h-screen overflow-x-clip">
      {/* Decorative sweeping apricot ribbon arcs matching the reference backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-75"
      >
        <defs>
          <linearGradient id={bgRibbon1Id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F9BC88" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FDE2C8" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id={bgRibbon2Id} x1="20%" y1="0%" x2="90%" y2="85%">
            <stop offset="0%" stopColor="#F6A665" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FDEBD9" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path
          d="M680 -60 C830 85, 810 210, 980 235 C1150 260, 1230 10, 1480 -20 L1480 420 C1250 380, 1110 470, 920 350 C760 250, 740 120, 620 -60 Z"
          fill={`url(#${bgRibbon1Id})`}
        />
        <ellipse cx="1140" cy="110" rx="280" ry="220" fill={`url(#${bgRibbon2Id})`} />
        <ellipse cx="1360" cy="820" rx="260" ry="210" fill={`url(#${bgRibbon1Id})`} opacity="0.4" />
      </svg>

      {/* ============================================================
          DESKTOP / TABLET SHELL (Sidebar + Main Workspace)
          ============================================================ */}
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1520px]">
        {/* LEFT SIDEBAR (Desktop lg+) */}
        <aside
          aria-label="Primary navigation"
          className="hidden w-[244px] shrink-0 flex-col justify-between border-r border-[#EED8C5]/60 bg-[#FDF3EA]/55 px-4 py-5 backdrop-blur-md lg:flex xl:w-[254px] xl:px-5"
        >
          <div>
            {/* Brand mark */}
            <Link
              href="/"
              aria-label="The Middleman home"
              className="group inline-flex items-center gap-2.5 rounded-xl px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
            >
              <MiddlemanMark className="h-[40px] w-[40px] shrink-0 transition-transform duration-300 motion-safe:group-hover:scale-105 motion-reduce:transition-none" />
              <span className="flex flex-col leading-[1.06] tracking-[-0.025em] text-[#171513]">
                <span className="text-[16.5px] font-extrabold">The</span>
                <span className="text-[16.5px] font-extrabold">Middleman</span>
              </span>
            </Link>

            {/* Primary Nav — static entrance for immediate high-frequency navigation */}
            <nav
              aria-label="Main menu"
              className="mt-6 space-y-1"
            >
              {/* Active Home pill */}
              <Link
                href="/"
                aria-current="page"
                className="tm-squash flex items-center gap-3.5 rounded-full border border-white/85 bg-white/55 px-4 py-2.5 text-[14px] font-semibold text-[#171513] shadow-[0_6px_18px_rgba(196,126,72,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <HomeFilledIcon className="h-[18px] w-[18px] shrink-0 text-[#1A1816]" />
                <span>Home</span>
              </Link>

              <Link
                href="/marketplace"
                className="tm-squash flex items-center gap-3.5 rounded-full px-4 py-2.5 text-[14px] font-medium text-[#2A2420] transition-colors hover:bg-white/55 hover:text-[#151311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <GridIcon className="h-[18px] w-[18px] shrink-0 text-[#2E2824]" />
                <span>Marketplace</span>
              </Link>

              <Link
                href="/orders"
                className="tm-squash flex items-center gap-3.5 rounded-full px-4 py-2.5 text-[14px] font-medium text-[#2A2420] transition-colors hover:bg-white/55 hover:text-[#151311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <BagIcon className="h-[18px] w-[18px] shrink-0 text-[#2E2824]" />
                <span>My Orders</span>
              </Link>

              <Link
                href="/payments"
                className="tm-squash flex items-center gap-3.5 rounded-full px-4 py-2.5 text-[14px] font-medium text-[#2A2420] transition-colors hover:bg-white/55 hover:text-[#151311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <WalletIcon className="h-[18px] w-[18px] shrink-0 text-[#2E2824]" />
                <span>Wallet</span>
              </Link>

              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                className="tm-squash flex w-full items-center justify-between rounded-full px-4 py-2.5 text-left text-[14px] font-medium text-[#2A2420] transition-colors hover:bg-white/55 hover:text-[#151311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <span className="flex items-center gap-3.5">
                  <BellIcon className="h-[18px] w-[18px] shrink-0 text-[#2E2824]" />
                  <span>Notifications</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className="inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#EF4433] px-1.5 text-[11px] font-bold leading-none text-white shadow-[0_3px_10px_rgba(239,68,51,0.35)]"
                    aria-label={`${badgeCount} unread notifications`}
                  >
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                className="tm-squash flex w-full items-center gap-3.5 rounded-full px-4 py-2.5 text-left text-[14px] font-medium text-[#2A2420] transition-colors hover:bg-white/55 hover:text-[#151311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <DotsIcon className="h-[18px] w-[18px] shrink-0 text-[#2E2824]" />
                <span>More</span>
              </button>
            </nav>
          </div>

          {/* Bottom Sidebar Cards */}
          <div className="mt-5 space-y-3">
            {/* Grow with The Middleman Card */}
            <div
              className="tm-stagger tm-promo-surface rounded-[22px] px-4 py-4 text-center"
              style={{ ["--tm-delay" as string]: "130ms" }}
            >
              <div className="mx-auto flex h-10 w-10 items-center justify-center">
                <RocketIcon className="h-9 w-9 drop-shadow-[0_6px_12px_rgba(235,84,22,0.22)]" />
              </div>
              <h2 className="mt-1.5 text-[14.5px] font-bold leading-[1.22] tracking-[-0.015em] text-[#171513]">
                Grow with
                <br />
                The Middleman
              </h2>
              <p className="mt-1 text-[11.5px] text-[#5B4F45]">
                Sell. Buy. Earn more.
              </p>
              <Link
                href="/onboarding/seller"
                className="tm-press-primary group mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C1F24] px-4 py-2 text-[12px] font-semibold text-white shadow-[0_8px_18px_rgba(24,27,32,0.22)] hover:bg-[#111317] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2"
              >
                <span>Learn More</span>
                <IconSwap>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </IconSwap>
              </Link>
            </div>

            {/* Account / Sign-in Panel (always renders loading, sign-in CTA, or signed-in profile) */}
            {authStatus === "loading" ? (
              <div
                role="status"
                aria-label="Checking account session"
                className="tm-glass-card flex items-center gap-2.5 rounded-[20px] px-3 py-3"
              >
                <span
                  aria-hidden="true"
                  className="h-9 w-9 shrink-0 rounded-full bg-[#EAD8C7] motion-safe:animate-pulse"
                />
                <div className="min-w-0 flex-1 space-y-1.5" aria-hidden="true">
                  <div className="h-3 w-24 rounded-full bg-[#E5D2BF] motion-safe:animate-pulse" />
                  <div className="h-2.5 w-16 rounded-full bg-[#EDE0D3] motion-safe:animate-pulse" />
                </div>
                <span className="sr-only">Checking account session…</span>
              </div>
            ) : authStatus === "signed_in" && liveUser ? (
              <Link
                href="/profile"
                title="View your profile"
                className="tm-squash tm-glass-card group flex items-center gap-2 rounded-[20px] px-2.5 py-2.5 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF6A00] text-xs font-bold text-white shadow-sm">
                  {userInitials(liveUser.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold leading-tight tracking-[-0.01em] text-[#171513]">
                    {liveUser.fullName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#6B6158]">
                    {liveUser.handle}
                  </p>
                </div>
                <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-[#5D544C] transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            ) : (
              <div className="tm-glass-card rounded-[20px] p-3">
                <p className="text-[12.5px] font-bold leading-tight text-[#171513]">
                  Sign in to your account
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#6B6158]">
                  Track orders, wallet &amp; listings.
                </p>
                <Link
                  href="/signup?mode=signin"
                  className="tm-press-primary group mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF6E0A] to-[#F25A00] px-3.5 py-2 text-[12px] font-semibold text-white shadow-[0_8px_18px_rgba(242,90,0,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171513] focus-visible:ring-offset-2"
                >
                  <span>Sign in</span>
                  <IconSwap>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </IconSwap>
                </Link>
              </div>
            )}
          </div>
        </aside>

        {/* MAIN CONTENT WORKSPACE */}
        <main className="flex min-w-0 flex-1 flex-col px-4 pb-28 pt-4 sm:px-6 lg:px-6 lg:pb-5 lg:pt-5 xl:px-7">
          {/* ============================================================
              MOBILE TOP HEADER (< lg) — deliberate mobile app header
              ============================================================ */}
          <header className="mb-3.5 flex items-center justify-between gap-2 lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
            >
              <MiddlemanMark className="h-9 w-9 shrink-0" />
              <span className="flex flex-col leading-[1.05] tracking-[-0.02em] text-[#171513]">
                <span className="text-[14.5px] font-extrabold">The</span>
                <span className="text-[14.5px] font-extrabold">Middleman</span>
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                aria-label="Open notifications"
                className="tm-press-icon relative flex h-10 w-10 items-center justify-center rounded-full border border-white/85 bg-white/85 text-[#1F1C19] shadow-[0_6px_16px_rgba(176,114,64,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <BellIcon className="h-[18px] w-[18px]" />
                {badgeCount > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#EF4433] ring-2 ring-white" />
                )}
              </button>

              {authStatus === "loading" ? (
                <span
                  role="status"
                  aria-label="Checking session"
                  className="inline-flex h-10 w-[74px] items-center justify-center rounded-full border border-white/85 bg-white/75 px-3 shadow-[0_6px_16px_rgba(176,114,64,0.08)]"
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-10 rounded-full bg-[#E5D2BF] motion-safe:animate-pulse"
                  />
                  <span className="sr-only">Checking session…</span>
                </span>
              ) : authStatus === "signed_in" && liveUser ? (
                <Link
                  href="/profile"
                  aria-label="Account profile"
                  className="tm-press-icon relative h-10 w-10 overflow-hidden rounded-full border-2 border-white shadow-[0_6px_16px_rgba(176,114,64,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                >
                  <span className="flex h-full w-full items-center justify-center bg-[#FF6A00] text-xs font-bold text-white">
                    {userInitials(liveUser.fullName)}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/signup?mode=signin"
                  className="tm-press-primary inline-flex h-10 items-center justify-center rounded-full bg-[#1C1F24] px-3.5 text-[12px] font-semibold text-white shadow-[0_6px_16px_rgba(24,27,32,0.18)] hover:bg-[#111317] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                >
                  Sign in
                </Link>
              )}
            </div>
          </header>

          {/* ============================================================
              TOP BAR (Search + Bell + Create Listing CTA)
              ============================================================ */}
          <header className="mb-4 flex items-center justify-between gap-3">
            {/* Search Pill */}
            <form
              onSubmit={handleSearchSubmit}
              className="group flex h-[44px] w-full items-center gap-2.5 rounded-full border border-white/90 bg-[#FFFBF7]/88 px-4 shadow-[0_8px_24px_rgba(176,114,64,0.09),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-[#FF6A00]/45 focus-within:bg-white focus-within:shadow-[0_10px_28px_rgba(255,106,0,0.12)] lg:max-w-[590px]"
            >
              <SearchIcon className="h-[17px] w-[17px] shrink-0 text-[#5B534B] transition-colors group-focus-within:text-[#FF6A00]" />
              <input
                id="home-search"
                name="q"
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search for products, sellers or categories..."
                aria-label="Search for products, sellers or categories"
                className="w-full bg-transparent text-[13.5px] text-[#1A1816] placeholder-[#7B7167] outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label="Open quick search command palette"
                className="tm-squash hidden shrink-0 items-center gap-1 rounded-[7px] bg-[#EFE3D7]/85 px-2 py-1 text-[11px] font-semibold text-[#5C534B] hover:bg-[#E7D5C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] sm:inline-flex"
              >
                <span>⌘</span>
                <span>K</span>
              </button>
            </form>

            {/* Desktop Right Top Controls */}
            <div className="hidden shrink-0 items-center gap-3 lg:flex">
              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                aria-label={`Notifications${badgeCount > 0 ? `, ${badgeCount} unread` : ""}`}
                className="tm-press-icon relative flex h-[44px] w-[44px] items-center justify-center rounded-full border border-white/90 bg-[#FFFBF7]/88 text-[#1B1917] shadow-[0_8px_22px_rgba(176,114,64,0.09)] backdrop-blur-md hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <BellIcon className="h-[19px] w-[19px]" />
                {badgeCount > 0 && (
                  <span className="absolute right-[10px] top-[9px] h-[8px] w-[8px] rounded-full bg-[#EF4433] ring-2 ring-[#FFFBF7]" />
                )}
              </button>

              <Link
                href="/gigs/new"
                className="tm-edge-glow tm-press-primary group inline-flex h-[44px] items-center gap-2 rounded-full bg-[#191C21] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_rgba(20,23,28,0.22)] hover:bg-[#101216] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2"
              >
                <span>Create Listing</span>
                <IconSwap direction="up">
                  <PlusIcon className="h-4 w-4" />
                </IconSwap>
              </Link>
            </div>
          </header>

          {/* ============================================================
              MAIN 2-COLUMN ASYMMETRIC DASHBOARD GRID
              ============================================================ */}
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_316px] xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-5">
            {/* LEFT / CENTER COLUMN */}
            <div className="flex min-w-0 flex-col justify-between gap-4 xl:gap-5">
              {/* 1. HERO BANNER CARD (Lead entrance at 0ms) */}
              <section
                aria-label="Featured highlight"
                className="tm-stagger tm-hero-surface relative overflow-hidden rounded-[24px] px-5 py-5 sm:px-7 sm:py-6 lg:min-h-[296px] lg:px-7 lg:py-7"
                style={{ ["--tm-delay" as string]: "0ms" }}
              >
                <div className="relative z-10 grid grid-cols-1 items-center gap-3 md:grid-cols-[1.15fr_0.85fr]">
                  {/* Hero Left Copy */}
                  <div
                    key={activeSlide.id}
                    className={`flex flex-col items-start ${heroSlideChanged ? "tm-hero-slide-enter" : ""}`}
                  >
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/75 bg-white/82 px-3 py-1.5 text-[11.5px] font-semibold text-[#241E1A] shadow-[0_4px_12px_rgba(196,105,38,0.08)] backdrop-blur-sm">
                      <span className="h-2 w-2 rounded-full bg-[#FF6A00]" />
                      {activeSlide.badge}
                    </span>

                    <h1 className="mt-4 text-[28px] font-extrabold leading-[1.08] tracking-[-0.032em] text-[#171513] sm:text-[34px] xl:text-[38px]">
                      <span className="block">{activeSlide.headlineLine1}</span>
                      <span className="block text-[#F4600C] lg:whitespace-nowrap">
                        {activeSlide.headlineLine2}
                      </span>
                    </h1>

                    <p className="mt-3 max-w-[335px] text-[13.5px] leading-[1.46] text-[#3A2E26] sm:text-[14.5px]">
                      {activeSlide.subcopy}
                    </p>

                    <Link
                      href={activeSlide.ctaHref}
                      className="tm-edge-glow tm-press-primary group mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF6E0A] to-[#F25A00] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_rgba(242,90,0,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171513] focus-visible:ring-offset-2"
                    >
                      <span>{activeSlide.ctaLabel}</span>
                      {activeSlide.id === "escrow" ? (
                        <IconSwap hoverIcon={<ArrowRightIcon className="h-4 w-4" />}>
                          <LockIcon className="h-4 w-4" />
                        </IconSwap>
                      ) : (
                        <IconSwap>
                          <ArrowRightIcon className="h-4 w-4" />
                        </IconSwap>
                      )}
                    </Link>
                  </div>

                  {/* Hero Right Laptop Visual */}
                  <div className="hidden h-[234px] w-full md:block lg:h-[246px]">
                    <HeroLaptopScene slideIndex={heroIndex} />
                  </div>
                </div>

                {/* Carousel Dots (expanded touch target, exact visual pill sizing, roving focus arrow-key nav) */}
                <div
                  className="relative z-20 mt-3 flex items-center justify-center md:absolute md:bottom-1.5 md:left-1/2 md:mt-0 md:-translate-x-1/2"
                  role="tablist"
                  aria-label="Hero slides"
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      selectHeroSlide(heroIndex + 1, true);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      selectHeroSlide(heroIndex - 1, true);
                    }
                  }}
                >
                  {HERO_SLIDES.map((slide, idx) => {
                    const isActive = idx === heroIndex;
                    return (
                      <button
                        key={slide.id}
                        ref={(el) => {
                          heroTabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        aria-label={`Show slide ${idx + 1}: ${slide.badge}`}
                        onClick={() => selectHeroSlide(idx)}
                        className="group flex h-7 items-center justify-center rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1B18]"
                      >
                        <span
                          className={`block h-[6px] rounded-full transition-[width,background-color] duration-250 motion-reduce:transition-none ${
                            isActive
                              ? "w-4 bg-[#1C1B18]"
                              : "w-[6px] bg-[#1C1B18]/25 group-hover:bg-[#1C1B18]/45"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* MOBILE-ONLY WALLET + QUICK ACTIONS STRIP */}
              <div className="grid grid-cols-1 gap-4 lg:hidden">
                {/* Mobile Wallet Card */}
                <section
                  aria-label="Your Wallet"
                  className="tm-wallet-surface relative overflow-hidden rounded-[22px] p-4"
                >
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <WalletFilledIcon className="h-[18px] w-[18px] text-[#352F2A]" />
                      <h2 className="text-[15px] font-bold text-[#181614]">Your Wallet</h2>
                      {walletIsDemo && (
                        <span className="rounded-full bg-[#F5E4D3] px-2 py-0.5 text-[10px] font-semibold text-[#8A5A32]">
                          Demo
                        </span>
                      )}
                    </div>
                    <Link
                      href="/payments"
                      className="group inline-flex items-center gap-1 rounded-md text-[12px] font-semibold text-[#3C352E] hover:text-[#FF6A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                    >
                      <span>View Wallet</span>
                      <IconSwap>
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </IconSwap>
                    </Link>
                  </div>

                  <div className="relative z-10 mt-2.5 flex items-baseline gap-2.5 pb-1">
                    <OdometerAmount
                      amount={walletAmount}
                      className="text-[26px] font-extrabold tracking-[-0.025em] text-[#141312]"
                    />
                    {walletIsDemo && (
                      <span className="inline-flex items-center gap-0.5 text-[12.5px] font-bold text-[#15803D]">
                        <ArrowUpIcon className="h-3 w-3" />
                        <span>{SEEDED_WALLET.deltaPercent}%</span>
                      </span>
                    )}
                  </div>

                  <WalletSparkline />
                </section>

                {/* Mobile Quick Actions 2x2 */}
                <section
                  aria-label="Quick Actions"
                  className="tm-glass-card rounded-[22px] p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <BoltIcon className="h-[18px] w-[18px] text-[#FF6A00]" />
                    <h2 className="text-[16px] font-bold text-[#181614]">Quick Actions</h2>
                  </div>
                  <QuickActionsGrid compact />
                </section>
              </div>

              {/* 2. TRENDING PRODUCTS SECTION (static frame — individual cards stagger once) */}
              <section
                aria-label="Trending Products"
                className="tm-glass-card rounded-[24px] p-4 sm:p-5"
              >
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FlameIcon className="h-5 w-5 shrink-0" />
                    <h2 className="text-[17px] font-bold tracking-[-0.015em] text-[#171513]">
                      Trending Products
                    </h2>
                    {!liveProducts && (
                      <span
                        title="Displayed from seeded reference catalog until active listings are available"
                        className="hidden rounded-full bg-[#F5E7D9] px-2 py-0.5 text-[10.5px] font-semibold text-[#7F5A3B] sm:inline-flex"
                      >
                        Demo catalog
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {savedCount > 0 && (
                      <Link
                        href="/marketplace"
                        className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/12 px-2.5 py-1 text-[11px] font-semibold text-[#15803D] transition-colors hover:bg-[#16A34A]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
                      >
                        <span>{savedCount} shortlisted</span>
                      </Link>
                    )}
                    <Link
                      href="/marketplace"
                      className="group inline-flex items-center gap-1 rounded-md text-[13px] font-medium text-[#3C352E] transition-colors hover:text-[#FF6A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                    >
                      <span>See all</span>
                      <IconSwap>
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </IconSwap>
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-4">
                  {products.map((product, index) => {
                    const isSaved = Boolean(savedCartIds[product.id]);
                    const delayMs = PRODUCT_STAGGER_MS[Math.min(index, PRODUCT_STAGGER_MS.length - 1)];
                    return (
                      <article
                        key={product.id}
                        className="tm-stagger group flex flex-col"
                        style={{ ["--tm-delay" as string]: `${delayMs}ms` }}
                      >
                        <Link
                          href={product.href}
                          aria-label={product.ariaTitle}
                          className="block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                        >
                          <div className="relative aspect-[1.04/1] w-full overflow-hidden rounded-[16px] shadow-[0_8px_20px_rgba(32,24,18,0.10)] transition-[transform,box-shadow] duration-300 group-hover:shadow-[0_14px_28px_rgba(32,24,18,0.16)] motion-safe:group-hover:-translate-y-1 motion-reduce:transition-none">
                            <ProductThumbnail product={product} />
                          </div>
                          <h3 className="mt-2.5 text-[13.5px] font-semibold leading-[1.3] text-[#1A1816] transition-colors group-hover:text-[#FF6A00]">
                            {product.title}
                          </h3>
                        </Link>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-[14.5px] font-bold tabular-nums text-[#171513]">
                            {formatNairaWhole(product.priceNgn)}
                          </span>
                          <RingToCheckButton
                            checked={isSaved}
                            onClick={(e) => toggleSavedProduct(product.id, e)}
                            ariaLabel={
                              isSaved
                                ? `Remove ${product.ariaTitle} from shortlist`
                                : `Add ${product.ariaTitle} to shortlist`
                            }
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* 3. MARKETPLACE CATEGORIES ROW */}
              <section
                aria-label="Marketplace Categories"
                className="tm-stagger tm-glass-card rounded-[24px] p-4 sm:p-5"
                style={{ ["--tm-delay" as string]: "140ms" }}
              >
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GridIcon className="h-[18px] w-[18px] text-[#23201D]" />
                    <h2 className="text-[17px] font-bold tracking-[-0.015em] text-[#171513]">
                      Marketplace Categories
                    </h2>
                  </div>

                  <Link
                    href="/browse"
                    className="group inline-flex items-center gap-1 rounded-md text-[13px] font-medium text-[#3C352E] transition-colors hover:text-[#FF6A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                  >
                    <span>See all</span>
                    <IconSwap>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </IconSwap>
                  </Link>
                </div>

                {/* Deliberate 2-col readable horizontal tiles on mobile; proportional 6-tile row on desktop */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-[1fr_1.16fr_1fr_0.86fr_0.98fr_66px]">
                  {MARKETPLACE_CATEGORIES.map((category) => (
                    <Link
                      key={category.id}
                      href={category.href}
                      className="tm-inner-tile tm-squash group flex items-center justify-start gap-2.5 rounded-[16px] px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] md:h-[82px] md:flex-col md:justify-center md:gap-2 md:px-1.5 md:py-2 md:text-center"
                    >
                      <span className="shrink-0 transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-reduce:transition-none">
                        <CategoryIcon kind={category.icon} className="h-[21px] w-[21px]" />
                      </span>
                      <span className="text-[12px] font-semibold leading-tight tracking-[-0.01em] text-[#231F1C] md:whitespace-nowrap md:text-[11px] xl:text-[11.5px]">
                        {category.label}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN */}
            <aside
              aria-label="Account overview and quick actions"
              className="flex flex-col gap-4 xl:gap-5"
            >
              {/* 1. QUICK ACTIONS 2x2 (Desktop only) */}
              <section
                aria-label="Quick Actions"
                className="tm-stagger tm-glass-card hidden rounded-[24px] p-4 xl:p-5 lg:block"
                style={{ ["--tm-delay" as string]: "55ms" }}
              >
                <div className="mb-3.5 flex items-center gap-2">
                  <BoltIcon className="h-5 w-5 text-[#FF6A00]" />
                  <h2 className="text-[17px] font-bold tracking-[-0.015em] text-[#171513]">
                    Quick Actions
                  </h2>
                </div>
                <QuickActionsGrid />
              </section>

              {/* 2. YOUR WALLET CARD (Desktop only) */}
              <section
                aria-label="Your Wallet"
                className="tm-stagger tm-wallet-surface relative hidden overflow-hidden rounded-[24px] p-4 xl:p-5 lg:block"
                style={{ ["--tm-delay" as string]: "100ms" }}
              >
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <WalletFilledIcon className="h-[18px] w-[18px] text-[#352F2A]" />
                    <h2 className="text-[15.5px] font-bold text-[#171513]">
                      Your Wallet
                    </h2>
                  </div>
                  <Link
                    href="/payments"
                    className="group inline-flex items-center gap-1 rounded-md text-[12px] font-medium text-[#3C352E] transition-colors hover:text-[#FF6A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                  >
                    <span>View Wallet</span>
                    <IconSwap>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </IconSwap>
                  </Link>
                </div>

                <div className="relative z-10 mt-3 flex items-baseline gap-2.5 pb-5">
                  <OdometerAmount
                    amount={walletAmount}
                    className="text-[26px] font-extrabold tracking-[-0.03em] text-[#141312] xl:text-[28px]"
                  />
                  {walletIsDemo && (
                    <span className="inline-flex items-center gap-0.5 text-[13px] font-bold text-[#15803D]">
                      <ArrowUpIcon className="h-3.5 w-3.5" />
                      <span>{SEEDED_WALLET.deltaPercent}%</span>
                    </span>
                  )}
                </div>

                {walletIsDemo && (
                  <p className="relative z-10 -mt-4 text-[10.5px] font-medium text-[#8B7664]">
                    Seeded demo preview
                  </p>
                )}

                <WalletSparkline />
              </section>

              {/* 3. DARK "SECURE & TRUSTED" CARD */}
              <Link
                href="/disputes"
                className="tm-stagger tm-squash group flex items-center gap-3.5 rounded-[22px] bg-gradient-to-br from-[#202429] to-[#16191D] px-5 py-4 text-white shadow-[0_14px_30px_rgba(20,22,26,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2"
                style={{ ["--tm-delay" as string]: "170ms" }}
              >
                <ShieldCheckIcon className="h-9 w-9 shrink-0 drop-shadow-[0_4px_10px_rgba(34,197,94,0.28)]" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[14.5px] font-bold leading-snug text-white">
                    Secure &amp; Trusted
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#A6ACB4]">
                    Your transactions are safe with us.
                  </p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors group-hover:bg-white/18">
                  <IconSwap>
                    <ArrowRightIcon className="h-4 w-4" />
                  </IconSwap>
                </span>
              </Link>

              {/* 4. "THE MIDDLEMAN FOR BUSINESSES" DARK GREEN CARD */}
              <Link
                href="/about"
                className="tm-stagger tm-squash group relative flex min-h-[168px] flex-1 flex-col justify-between overflow-hidden rounded-[24px] bg-[#103028] p-5 text-white shadow-[0_16px_34px_rgba(12,40,32,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2"
                style={{ ["--tm-delay" as string]: "195ms" }}
              >
                {/* Right-side architectural tower photo revealed in a graceful curve */}
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 w-[49%] overflow-hidden sm:w-[50%]"
                  style={{
                    borderTopLeftRadius: "96px 176px",
                    borderBottomLeftRadius: "30px 90px",
                  }}
                >
                  <Image
                    src="/home/business-tower.jpg"
                    alt="Modern office building representing The Middleman for Businesses"
                    fill
                    priority
                    sizes="(max-width: 1024px) 55vw, 220px"
                    className="object-cover object-center brightness-105 contrast-[1.04] transition-transform duration-500 ease-out motion-safe:group-hover:scale-105 motion-reduce:transition-none"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(96deg, rgba(16,48,40,0.82) 0%, rgba(16,48,40,0.2) 30%, rgba(16,48,40,0.03) 100%)",
                    }}
                  />
                </div>

                <div className="relative z-10 max-w-[164px]">
                  <span className="inline-flex items-center rounded-full bg-[#248A55] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                    New
                  </span>
                  <h2 className="mt-2.5 text-[18px] font-bold leading-[1.18] tracking-[-0.015em] text-white">
                    The Middleman
                    <br />
                    for Businesses
                  </h2>
                  <p className="mt-2 text-[12px] leading-[1.42] text-white/85">
                    Power your business with
                    <br />
                    trusted digital solutions.
                  </p>
                </div>

                <span className="relative z-10 ml-auto mt-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#14181B] shadow-[0_6px_16px_rgba(0,0,0,0.22)]">
                  <IconSwap>
                    <ArrowRightIcon className="h-4 w-4" />
                  </IconSwap>
                </span>
              </Link>

              {/* Mobile-only Grow promo card */}
              <div className="tm-promo-surface flex items-center gap-4 rounded-[22px] p-4 lg:hidden">
                <RocketIcon className="h-11 w-11 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[14.5px] font-bold text-[#171513]">
                    Grow with The Middleman
                  </h2>
                  <p className="text-[12px] text-[#5B4F45]">Sell. Buy. Earn more.</p>
                </div>
                <Link
                  href="/onboarding/seller"
                  className="tm-press-primary shrink-0 rounded-full bg-[#1C1F24] px-3.5 py-2 text-[12px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
                >
                  Learn More
                </Link>
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* ============================================================
          MOBILE BOTTOM NAVIGATION BAR (< lg)
          ============================================================ */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EED8C5]/80 bg-[#FFF9F4]/94 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid h-[66px] max-w-md grid-cols-5 items-center px-2">
          <Link
            href="/"
            aria-current="page"
            className="tm-squash flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-bold text-[#FF6A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            <HomeFilledIcon className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href="/marketplace"
            className="tm-squash flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-medium text-[#5D544C] hover:text-[#171513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            <GridIcon className="h-5 w-5" />
            <span>Market</span>
          </Link>

          <div className="relative flex justify-center">
            <Link
              href="/gigs/new"
              aria-label="Create Listing"
              className="tm-edge-glow tm-press-primary -mt-7 flex h-[52px] w-[52px] items-center justify-center rounded-full border-4 border-[#FFF9F4] bg-gradient-to-br from-[#FF7414] to-[#EF5600] text-white shadow-[0_10px_24px_rgba(242,90,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171513] focus-visible:ring-offset-2"
            >
              <PlusIcon className="h-6 w-6" />
            </Link>
          </div>

          <Link
            href="/orders"
            className="tm-squash flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-medium text-[#5D544C] hover:text-[#171513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            <BagIcon className="h-5 w-5" />
            <span>Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="tm-squash flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-medium text-[#5D544C] hover:text-[#171513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          >
            <DotsIcon className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Interactive Overlays */}
      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        products={products}
        initialQuery={searchValue}
      />
      <NotificationsPopover
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        items={SEEDED_NOTIFICATIONS}
        readIds={readNotifIds}
        onToggleRead={toggleNotificationRead}
        liveUnreadCount={liveUnreadCount}
      />
      <MoreMenuPopover open={moreOpen} onClose={() => setMoreOpen(false)} />
    </div>
  );
}

function QuickActionsGrid({ compact = false }: { compact?: boolean }) {
  const tileHeight = compact ? "h-[90px]" : "h-[98px]";
  return (
    <div className="grid grid-cols-2 gap-3">
      <Link
        href="/gigs/new"
        className={`tm-inner-tile tm-squash group flex ${tileHeight} flex-col items-center justify-center gap-2 rounded-[18px] px-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]`}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FF7B1C] to-[#F25A00] text-white shadow-[0_6px_14px_rgba(242,90,0,0.3)] transition-transform duration-200 motion-safe:group-hover:scale-105 motion-reduce:transition-none">
          <PlusIcon className="h-[18px] w-[18px]" />
        </span>
        <span className="text-[12.5px] font-semibold leading-[1.2] text-[#1C1917]">
          Create
          <br />
          Listing
        </span>
      </Link>

      <Link
        href="/marketplace"
        className={`tm-inner-tile tm-squash group flex ${tileHeight} flex-col items-center justify-center gap-2 rounded-[18px] px-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]`}
      >
        <span className="flex h-9 w-9 items-center justify-center text-[#23262C] transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-reduce:transition-none">
          <BagIcon className="h-6 w-6" />
        </span>
        <span className="text-[12.5px] font-semibold leading-[1.2] text-[#1C1917]">
          Browse
          <br />
          Products
        </span>
      </Link>

      <Link
        href="/orders"
        className={`tm-inner-tile tm-squash group flex ${tileHeight} flex-col items-center justify-center gap-2 rounded-[18px] px-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]`}
      >
        <span className="flex h-9 w-9 items-center justify-center text-[#23262C] transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-reduce:transition-none">
          <TagFilledIcon className="h-6 w-6" />
        </span>
        <span className="text-[12.5px] font-semibold leading-[1.2] text-[#1C1917]">
          View Orders
        </span>
      </Link>

      <Link
        href="/payments"
        className={`tm-inner-tile tm-squash group flex ${tileHeight} flex-col items-center justify-center gap-2 rounded-[18px] px-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]`}
      >
        <span className="flex h-9 w-9 items-center justify-center text-[#23262C] transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-reduce:transition-none">
          <WalletFilledIcon className="h-6 w-6" />
        </span>
        <span className="text-[12.5px] font-semibold leading-[1.2] text-[#1C1917]">
          Top Up
          <br />
          Wallet
        </span>
      </Link>
    </div>
  );
}

function WalletSparkline() {
  const fillId = useId();
  return (
    <svg
      viewBox="0 0 180 62"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 right-0 h-[56px] w-[152px]"
    >
      <defs>
        <linearGradient id={fillId} x1="90" y1="6" x2="90" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7A1A" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FF7A1A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M8 58 C24 55, 36 30, 56 32 C76 34, 86 48, 102 36 C118 24, 126 10, 142 12 C156 14, 166 26, 180 18 L180 62 L8 62 Z"
        fill={`url(#${fillId})`}
      />
      <path
        d="M8 58 C24 55, 36 30, 56 32 C76 34, 86 48, 102 36 C118 24, 126 10, 142 12 C156 14, 166 26, 180 18"
        stroke="#FF6E0A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
