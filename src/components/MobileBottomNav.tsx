"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  Zap,
  Languages,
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

  const navItems = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      label: "Papers",
      href: "/papers",
      icon: FileText,
      isActive: pathname?.startsWith("/papers"),
    },
    {
      label: "English",
      href: "/english",
      icon: Languages,
      badge: "NEW",
      isActive:
        pathname?.startsWith("/english") || pathname?.startsWith("/vocab"),
    },
    {
      label: "Quiz",
      href: "/daily-quiz",
      icon: Zap,
      isActive: pathname?.startsWith("/daily-quiz"),
    },
    {
      label: user ? "Account" : "Login",
      href: user ? "/dashboard" : "/login",
      icon: user ? LayoutDashboard : LogIn,
      isActive:
        pathname?.startsWith("/dashboard") || pathname?.startsWith("/login"),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation Bar"
      className="fixed bottom-0 left-0 right-0 z-50 flex lg:hidden items-center justify-around bg-white/95 backdrop-blur-2xl border-t border-slate-200/90 pt-1.5 px-1.5 pb-safe shadow-[0_-6px_24px_rgba(15,23,42,0.08)] touch-manipulation select-none"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.isActive;

        return (
          <Link
            key={item.label}
            href={item.href}
            prefetch={true}
            className={`relative flex flex-col items-center justify-center flex-1 min-w-0 min-h-[50px] py-1 px-0.5 rounded-xl transition-all duration-150 active:scale-95 touch-manipulation cursor-pointer ${
              active
                ? "text-blue-700 font-black"
                : "text-slate-500 font-semibold hover:text-slate-900"
            }`}
          >
            {active && (
              <span className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-blue-50/90 -z-10 border border-blue-100" />
            )}

            <div className="relative flex items-center justify-center">
              <Icon
                className={`h-5 w-5 transition-transform duration-150 ${
                  active
                    ? "text-blue-600 stroke-[2.4] scale-105"
                    : "text-slate-400 stroke-[1.9]"
                }`}
              />
              {item.badge && (
                <span className="absolute -top-1.5 -right-3.5 rounded-full bg-indigo-600 px-1 py-px text-[7.5px] font-black leading-none text-white uppercase tracking-tight">
                  {item.badge}
                </span>
              )}
            </div>

            <span
              className={`text-[10px] mt-1 leading-none tracking-tight truncate max-w-full ${
                active ? "font-black text-blue-700" : "text-slate-500"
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
