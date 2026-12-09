"use client";

import { AuthGuard } from "@/components/auth-guard";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { CommandPalette } from "@/components/layout/command-palette";
import { DemoBanner } from "@/components/layout/demo-banner";
import { RailProvider } from "@/components/layout/rail-context";
import { RailOffset } from "@/components/layout/rail-offset";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { safeReturnPath } from "@/lib/safe-return";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (user && user.onboardingCompleted === false) {
      const next = safeReturnPath(`${window.location.pathname}${window.location.search}`);
      router.push(next ? `/onboarding/?next=${encodeURIComponent(next)}` : "/onboarding");
    } else {
      setChecked(true);
    }
  }, [user, router]);

  // Don't render until we've checked onboarding status
  // But if onboardingCompleted is undefined (existing users), let them through
  if (!checked && user?.onboardingCompleted === false) return null;

  return (
    <AuthGuard>
      <RailProvider>
        <div className="min-h-screen bg-[var(--color-bg-primary)]">
          <Sidebar />
          {/* Content leaves room for whichever width the rail is at. */}
          <RailOffset>
            <DemoBanner />
            <Header user={{ email: user?.email || "", name: user?.name }} />
            <main className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">{children}</main>
          </RailOffset>
          <MobileNav />
          <CommandPalette />
        </div>
      </RailProvider>
    </AuthGuard>
  );
}
