"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import UserNav from "@/components/UserNav";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import GuestSessionGateModal from "@/components/GuestSessionGateModal";
import AnnouncementModal from "@/components/AnnouncementModal";
import TopGovernmentDisclaimer from "@/components/TopGovernmentDisclaimer";
import AppAnnouncementStrip from "@/components/AppAnnouncementStrip";
import AdBannerSlot from "@/components/AdBannerSlot";
import WebPushPrompt from "@/components/WebPushPrompt";
import WebPresenceTracker from "@/components/WebPresenceTracker";
import { TopDisclaimerConfig } from "@/lib/static-pages-store";
import type { MenuItemConfig } from "@/lib/navigation-types";
import type { FooterConfig } from "@/lib/footer-types";

export default function MainLayoutWrapper({
  children,
  topDisclaimer,
  initialNavItems,
  initialFooterConfig,
}: {
  children: React.ReactNode;
  topDisclaimer?: TopDisclaimerConfig;
  initialNavItems?: MenuItemConfig[];
  initialFooterConfig?: FooterConfig;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const isTestRoute = pathname?.startsWith("/take-test");
  const [isInAppWebView, setIsInAppWebView] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      setIsInAppWebView(sp.get("inapp") === "1" || sp.get("embed") === "app");
    } catch {}
  }, [pathname]);

  if (isAdminRoute) {
    return <main className="min-h-screen bg-slate-900 text-slate-100 font-sans">{children}</main>;
  }

  // Standalone Android WebView or immersive CBT exam hall: hide website chrome
  if (isTestRoute || isInAppWebView) {
    return (
      <main className={isTestRoute ? "h-screen w-full max-w-full overflow-hidden bg-[#F0F2F5] text-slate-900 font-sans" : "min-h-screen w-full max-w-full overflow-x-clip bg-slate-50 text-slate-900 font-sans"}>
        {!isInAppWebView && <GuestSessionGateModal />}
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-slate-50 text-slate-900 antialiased font-sans flex flex-col justify-between">
      <TopGovernmentDisclaimer config={topDisclaimer} />
      <AppAnnouncementStrip />
      <AdBannerSlot slotKey="global_top_bar" />
      <UserNav initialNavItems={initialNavItems} />
      <GuestSessionGateModal />
      <AnnouncementModal />
      <main className="flex-1 w-full max-w-full">{children}</main>
      <Footer initialConfig={initialFooterConfig} />
      <MobileBottomNav />
      <WebPushPrompt />
      <WebPresenceTracker />
      <div className="fixed bottom-14 sm:bottom-4 inset-x-0 z-40 px-3 pointer-events-none">
        <div className="max-w-3xl mx-auto pointer-events-auto">
          <AdBannerSlot slotKey="global_bottom_bar" />
        </div>
      </div>
    </div>
  );
}
