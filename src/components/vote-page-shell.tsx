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
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <Breadcrumb items={breadcrumbItems} />

          <div className="mt-2 pb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              {avatar}
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-bold tracking-tight leading-tight md:text-3xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-1 truncate text-sm text-muted-foreground">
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
          </div>

          {children}
        </div>
      </main>
    </>
  );
}
