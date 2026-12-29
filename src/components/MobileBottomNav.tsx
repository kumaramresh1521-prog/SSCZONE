"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  Target,
  Newspaper,
  LayoutDashboard,
  LogIn,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Hide bottom nav on full-screen CBT exam pages
  if (pathname?.startsWith("/take-test/")) {
    return null;
  }

  const isTrackActive = Boolean(pathname?.startsWith("/syllabus"));

  const navItems = [
    {
      key: "home",
      label: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      key: "papers",
      label: "Papers",
      href: "/papers",
      icon: FileText,
      isActive: Boolean(pathname?.startsWith("/papers")),
    },
    {
      key: "track",
      label: "TRACK",
      href: "/syllabus",
      icon: Target,
      isCenter: true,
      isActive: isTrackActive,
    },
    {
      key: "ca",
      label: "CA",
      href: "/current-affairs",
      icon: Newspaper,
      isActive: Boolean(pathname?.startsWith("/current-affairs")),
    },
    {
      key: "account",
      label: user ? "Account" : "Login",
      href: user ? "/dashboard" : "/login",
      icon: user ? LayoutDashboard : LogIn,
      isActive: Boolean(
        pathname?.startsWith("/dashboard") || pathname?.startsWith("/login")
      ),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation Bar"
      className="fixed bottom-0 left-0 right-0 z-50 flex lg:hidden items-end justify-around bg-white/95 backdrop-blur-2xl border-t border-slate-200/90 pt-1.5 px-1.5 pb-safe shadow-[0_-6px_24px_rgba(15,23,42,0.08)] touch-manipulation select-none"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.isActive;

        if (item.isCenter) {
          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch={true}
              aria-label="Syllabus Tracker"
              className="flex flex-col items-center justify-end flex-1 min-w-0 -mt-5 pb-0.5 active:scale-95 transition-transform touch-manipulation cursor-pointer"
            >
              <div
                className={`flex flex-col items-center justify-center h-[54px] w-[54px] rounded-full bg-indigo-600 text-white border-[4px] border-white shadow-lg transition-all ${
                  active
                    ? "ring-2 ring-indigo-300 shadow-indigo-600/40 scale-105 bg-indigo-700"
                    : "shadow-indigo-600/30 hover:bg-indigo-700"
                }`}
              >
                <Icon className="h-[19px] w-[19px] stroke-[2.3]" />
                <span className="text-[7.5px] font-black tracking-wider leading-none mt-0.5">
                  {item.label}
                </span>
              </div>
            </Link>
          );
        }

        return (
          <Link
            key={item.key}
            href={item.href}
            prefetch={true}
            className={`relative flex flex-col items-center justify-center flex-1 min-w-0 min-h-[48px] py-1 px-0.5 rounded-xl transition-all duration-150 active:scale-95 touch-manipulation cursor-pointer ${
              active
                ? "text-indigo-700 font-black"
                : "text-slate-500 font-semibold hover:text-slate-900"
            }`}
          >
            {active && (
              <span className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-indigo-50/90 -z-10 border border-indigo-100" />
            )}

            <Icon
              className={`h-5 w-5 transition-transform duration-150 ${
                active
                  ? "text-indigo-600 stroke-[2.4] scale-105"
                  : "text-slate-400 stroke-[1.9]"
              }`}
            />

            <span
              className={`text-[10px] mt-1 leading-none tracking-tight truncate max-w-full ${
                active ? "font-black text-indigo-700" : "text-slate-500"
              }`}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
