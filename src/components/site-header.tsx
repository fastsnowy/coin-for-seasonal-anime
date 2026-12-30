import Link from "next/link";
import { siteName } from "@/config/constant";
import { UserMenu } from "./user-menu";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  className?: string;
  maxWidth?: string;
  children?: React.ReactNode;
}

export function SiteHeader({
  className,
  maxWidth = "max-w-5xl",
  children,
}: SiteHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl pt-safe px-safe",
        className,
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-50 focus:inline-flex focus:h-11 focus:items-center focus:rounded-md focus:bg-primary focus:px-4 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        本文へスキップ
      </a>
      <div
        className={cn(
          "mx-auto flex min-h-16 w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6 md:h-16 md:flex-nowrap md:py-0 lg:px-8",
          maxWidth,
        )}
      >
        <Link
          href="/"
          className="order-1 -ml-1 inline-flex min-h-11 shrink-0 items-center truncate rounded-md px-1 text-base font-bold tracking-tight transition-colors hover:text-foreground/80"
        >
          {siteName}
        </Link>

        {children && (
          <div className="order-3 w-full md:order-2 md:w-auto">
            {children}
          </div>
        )}

        <div className="order-2 ml-auto flex shrink-0 items-center gap-2 md:order-3 md:ml-0">
          <UserMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
