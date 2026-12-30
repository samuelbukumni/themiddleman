export interface DemoProduct {
  id: string;
  title: string;
  ariaTitle: string;
  priceNgn: number;
  category: string;
  href: string;
  thumbnailType: "cloud" | "design-pro" | "web-dev" | "dev-tools" | "live";
  isDemo: boolean;
  sellerName?: string;
}

export interface HeroSlide {
  id: string;
  badge: string;
  headlineLine1: string;
  headlineLine2: string;
  subcopy: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface CategoryTile {
  id: string;
  label: string;
  href: string;
  icon: "software" | "courses" | "services" | "tech" | "business" | "more";
  narrow?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  href: string;
  isDemo: boolean;
}

export const SEEDED_USER = {
  fullName: "Samuel Oguntona",
  handle: "@buksamuel",
  avatarUrl: "/home/demo-avatar-samuel.jpg",
  isDemo: true,
};

export const SEEDED_WALLET = {
  balanceNgn: 12500.0,
  deltaPercent: 12,
  isDemo: true,
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "marketplace",
    badge: "Nigeria's #1 Marketplace",
    headlineLine1: "Buy. Sell. Trade.",
    headlineLine2: "The Middleman Way.",
    subcopy: "Digital products, services and more — safely, securely and seamlessly.",
    ctaLabel: "Explore Marketplace",
    ctaHref: "/marketplace",
  },
  {
    id: "escrow",
    badge: "Escrow-Protected Orders",
    headlineLine1: "Pay With Confidence.",
    headlineLine2: "Release On Approval.",
    subcopy: "Every Naira payment stays safely in escrow until your digital delivery is verified.",
    ctaLabel: "View Escrow Flow",
    ctaHref: "/payments",
  },
  {
    id: "sellers",
    badge: "Verified Nigerian Creators",
    headlineLine1: "Launch Your Store.",
    headlineLine2: "Earn Without Friction.",
    subcopy: "List code, templates, courses, and digital services for buyers across Nigeria.",
    ctaLabel: "Create a Listing",
    ctaHref: "/gigs/new",
  },
];

export const SEEDED_TRENDING_PRODUCTS: DemoProduct[] = [
  {
    id: "demo-cloud-credits",
    title: "Cloud Credits (100GB)",
    ariaTitle: "Cloud Credits (100GB)",
    priceNgn: 30000,
    category: "Software & Tools",
    href: "/marketplace?category=development&q=Cloud%20Credits",
    thumbnailType: "cloud",
    isDemo: true,
    sellerName: "Seeded catalog",
  },
  {
    id: "demo-design-kit-pro",
    title: "Premium Design Kit",
    ariaTitle: "Premium Design Kit Pro",
    priceNgn: 20000,
    category: "Digital Services",
    href: "/marketplace?category=design&q=Design%20Kit",
    thumbnailType: "design-pro",
    isDemo: true,
    sellerName: "Seeded catalog",
  },
  {
    id: "demo-web-dev-course",
    title: "Web Dev Course",
    ariaTitle: "Web Dev Course",
    priceNgn: 25000,
    category: "Courses & Learning",
    href: "/marketplace?category=development&q=Web%20Dev%20Course",
    thumbnailType: "web-dev",
    isDemo: true,
    sellerName: "Seeded catalog",
  },
  {
    id: "demo-dev-tools-pack",
    title: "Developer Tools Pack",
    ariaTitle: "Developer Tools Pack",
    priceNgn: 15000,
    category: "Tech & Dev",
    href: "/marketplace?category=development&q=Developer%20Tools",
    thumbnailType: "dev-tools",
    isDemo: true,
    sellerName: "Seeded catalog",
  },
];

export const MARKETPLACE_CATEGORIES: CategoryTile[] = [
  {
    id: "software",
    label: "Software & Tools",
    href: "/marketplace?category=development",
    icon: "software",
  },
  {
    id: "courses",
    label: "Courses & Learning",
    href: "/marketplace?category=writing",
    icon: "courses",
  },
  {
    id: "services",
    label: "Digital Services",
    href: "/marketplace?category=design",
    icon: "services",
  },
  {
    id: "tech",
    label: "Tech & Dev",
    href: "/marketplace?category=ai_assisted",
    icon: "tech",
  },
  {
    id: "business",
    label: "Business Tools",
    href: "/marketplace?category=marketing",
    icon: "business",
  },
  {
    id: "more",
    label: "More",
    href: "/browse",
    icon: "more",
    narrow: true,
  },
];

export const SEEDED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Escrow protection active",
    body: "All orders paid in Naira stay held until delivery is approved.",
    time: "2m ago",
    href: "/payments",
    isDemo: true,
  },
  {
    id: "notif-2",
    title: "Trending digital listings updated",
    body: "Explore verified Nigerian creators in Software, Design, and Dev.",
    time: "1h ago",
    href: "/marketplace",
    isDemo: true,
  },
  {
    id: "notif-3",
    title: "Become a verified seller",
    body: "Complete seller onboarding to publish listings and receive payouts.",
    time: "Today",
    href: "/onboarding/seller",
    isDemo: true,
  },
];

export const MORE_MENU_LINKS = [
  { label: "Browse Directory", href: "/browse", hint: "Explore all categories" },
  { label: "My Listings", href: "/gigs/mine", hint: "Manage your products" },
  { label: "Messages", href: "/messages", hint: "Buyer & seller chats" },
  { label: "Dispute Protection", href: "/disputes", hint: "Escrow resolution policy" },
  { label: "Seller Guidelines", href: "/seller-guidelines", hint: "Verification & listing rules" },
  { label: "About The Middleman", href: "/about", hint: "Trust model & mission" },
];

export function formatNairaWhole(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}
