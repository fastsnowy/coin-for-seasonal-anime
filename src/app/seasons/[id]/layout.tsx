import SeasonNavigation from "@/components/season-navigation";
import { SiteHeader } from "@/components/site-header";

export default function SeasonLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader>
        <SeasonNavigation />
      </SiteHeader>
      <main id="main-content" className="flex-1 bg-background px-safe">
        {children}
      </main>
    </>
  );
}
