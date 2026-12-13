import { Breadcrumb } from "@/components/breadcrumb";
import { SiteHeader } from "@/components/site-header";
import type { ReactNode } from "react";

export type BreadcrumbEntry = {
  label: string;
  href?: string;
};

export function VotePageShell({
  breadcrumbItems,
  title,
  subtitle,
  avatar,
  actions,
  children,
}: {
  breadcrumbItems: BreadcrumbEntry[];
  title: string;
  subtitle?: string;
  avatar?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-background">
      <SiteHeader maxWidth="max-w-4xl" />
      <div className="container mx-auto max-w-4xl px-4 py-6 pb-16">
        <Breadcrumb items={breadcrumbItems} />

        <header className="mt-4 pb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            {avatar}
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-extrabold tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </header>

        {children}
      </div>
    </main>
  );
}
