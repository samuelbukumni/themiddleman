import Link from "next/link";

export function DashboardLoadingPanel({
  label = "Checking your session…",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border border-line bg-paper p-6 sm:p-8 ${className}`}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-ember motion-safe:animate-pulse"
        />
        <p className="text-sm font-medium text-bone">{label}</p>
      </div>
      <div className="mt-5 space-y-3" aria-hidden="true">
        <div className="h-4 w-2/3 max-w-xs rounded-full bg-line/70 motion-safe:animate-pulse" />
        <div className="h-3.5 w-full max-w-md rounded-full bg-line/50 motion-safe:animate-pulse" />
        <div className="h-3.5 w-4/5 max-w-sm rounded-full bg-line/50 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

export function DashboardSignInPanel({
  eyebrow = "ACCOUNT REQUIRED",
  title,
  description,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-line bg-paper p-6 shadow-[0_12px_32px_rgba(31,21,12,0.05)] sm:p-8 ${className}`}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-lg">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[.16em] text-ember">
            {eyebrow}
          </p>
          <h2 className="mt-2 font-display text-xl font-bold text-bone sm:text-2xl">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
          <Link
            href="/signup?mode=signin"
            className="inline-flex items-center justify-center rounded-full bg-ember px-6 py-2.5 text-sm font-semibold text-ink shadow-md shadow-ember/20 transition-[transform,background-color] duration-200 hover:bg-ember/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.97]"
          >
            Sign in
          </Link>
          <Link
            href="/signup?mode=signup"
            className="inline-flex items-center justify-center rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-semibold text-bone transition-[transform,border-color] duration-200 hover:border-ember/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 motion-safe:active:scale-[0.98]"
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
