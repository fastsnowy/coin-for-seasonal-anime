"use client";

import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="パンくずリスト" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1 text-xs leading-normal text-muted-foreground">
        <li>
          <Link
            href="/"
            aria-label="ホーム"
            className="touch-target -ml-1 inline-flex min-h-11 items-center gap-1 rounded-md px-1 transition-colors hover:text-foreground"
          >
            <Home className="size-4 sm:size-3" aria-hidden="true" />
            <span className="hidden sm:inline">ホーム</span>
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={item.label} className="flex min-w-0 items-center gap-1">
            <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
            {item.href && i < items.length - 1 ? (
              <Link
                href={item.href}
                className="inline-flex min-h-11 items-center truncate rounded-md px-1 tabular-nums transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current="page"
                className="inline-flex min-h-11 items-center truncate px-1 font-medium tabular-nums text-foreground"
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
