"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  ChevronDown,
  ChevronRight,
  Search, 
  LayoutDashboard, 
  ShieldCheck, 
  LogOut, 
  LogIn, 
  Menu, 
  X,
  ExternalLink
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import NavigationIcon from "@/components/NavigationIcon";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { 
  MenuItemConfig, 
  DEFAULT_NAVIGATION_CONFIG 
} from "@/lib/navigation-store";
import { syncUserBookmarksWithSupabase } from "@/lib/user-attempts-store";

// In-memory module cache to avoid redundant fetches on every client navigation
let memoryNavCache: MenuItemConfig[] | null = null;
let memoryExamsCache: any[] | null = null;

export default function UserNav({ initialNavItems }: { initialNavItems?: MenuItemConfig[] } = {}) {
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  
  // Dynamic Navigation Configuration (hydrated from Server Layout — 0ms client wait!)
  const [navItems, setNavItems] = useState<MenuItemConfig[]>(
    memoryNavCache || (initialNavItems && initialNavItems.length > 0 ? initialNavItems : DEFAULT_NAVIGATION_CONFIG.items)
  );
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);
  const [mobileOpenDropdowns, setMobileOpenDropdowns] = useState<Record<string, boolean>>({});

  const [mounted, setMounted] = useState(false);
  
  const [sscSubExams, setSscSubExams] = useState<any[]>(memoryExamsCache || []);

  const pathname = usePathname();
  const router = useRouter();

  // Load Dynamic Navigation from API
  useEffect(() => {
    setMounted(true);

    // Function to load dynamic navigation
    const loadDynamicNav = async () => {
      try {
        const res = await fetch("/api/navigation");
        const data = await res.json();
        if (data && Array.isArray(data.items) && data.items.length > 0) {
          memoryNavCache = data.items;
          setNavItems(data.items);
        }
      } catch {}
    };

    // Seed module cache from SSR props so subsequent client navigations never refetch
    if (!memoryNavCache && initialNavItems && initialNavItems.length > 0) {
      memoryNavCache = initialNavItems;
    } else if (!memoryNavCache) {
      loadDynamicNav();
    }

    const handleNavChanged = () => {
      memoryNavCache = null;
      loadDynamicNav();
    };

    window.addEventListener("ssczone-navigation-changed", handleNavChanged);
    window.addEventListener("storage", (e) => {
      if (e.key === "ssczone_nav_ts") {
        handleNavChanged();
      }
    });

    // User auth & exams fetch
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const curUser = session?.user || null;
      setUser(curUser);
      if (curUser) {
        syncUserBookmarksWithSupabase().catch(() => {});
        const { data } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", curUser.id)
          .maybeSingle();
        setIsAdmin(data?.is_admin || false);
      }

      // Fetch active exams (use memory cache if already fetched)
      if (memoryExamsCache) {
        setSscSubExams(memoryExamsCache);
      } else {
        const { data: activeExams } = await supabase
          .from("exams")
          .select("id, title, slug, description")
          .eq("is_active", true)
          .order("sort_order");
          
        if (activeExams) {
          const mapped = activeExams.map(ex => ({
            name: ex.title,
            slug: ex.slug,
            desc: ex.description || "",
            badge: ""
          }));
          memoryExamsCache = mapped;
          setSscSubExams(mapped);
        }
      }
    })();

    const handleExamsChanged = async () => {
      memoryExamsCache = null;
      const { data: activeExams } = await supabase
        .from("exams")
        .select("id, title, slug, description")
        .eq("is_active", true)
        .order("sort_order");
        
      if (activeExams) {
        const mapped = activeExams.map(ex => ({
          name: ex.title,
          slug: ex.slug,
          desc: ex.description || "",
          badge: ""
        }));
        memoryExamsCache = mapped;
        setSscSubExams(mapped);
      }
    };

    window.addEventListener("ssczone-exams-changed", handleExamsChanged);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        e.key === "/" &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target as HTMLElement)?.isContentEditable
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const cur = session?.user || null;
      setUser(cur);
      if (cur) {
        syncUserBookmarksWithSupabase().catch(() => {});
      } else {
        setIsAdmin(false);
      }
    });

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("ssczone-exams-changed", handleExamsChanged);
      window.removeEventListener("ssczone-navigation-changed", handleNavChanged);
    };
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
    router.push("/");
    router.refresh();
  }

  // Filter only active menu items, sorted
  const activeNavItems = useMemo(() => {
    return navItems
      .filter((m) => m.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [navItems]);

  return (
    <>
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip bg-white/95 backdrop-blur-xl border-b border-slate-200/90 shadow-[0_4px_24px_-6px_rgba(15,23,42,0.08)]">
      <div className="mx-auto flex max-w-[1560px] w-full items-center justify-between gap-3 xl:gap-4 px-4 sm:px-5 xl:px-7 py-3 lg:py-3.5">
        
        {/* Clean Professional Brand Logo */}
        <div className="shrink-0" suppressHydrationWarning>
          <BrandLogo size="md" />
        </div>

        {/* Dynamic Desktop Main Navigation Bar */}
        <nav
          aria-label="Main Navigation"
          className="hidden lg:flex flex-nowrap items-center gap-0.5 xl:gap-1 rounded-2xl border border-slate-200/75 bg-slate-50/80 p-1 shrink-0"
        >
          {activeNavItems.map((menu) => {
            if (menu.is_dropdown) {
              const isExams = menu.id === "exams";
              const isOpen = activeDropdownId === menu.id;
              const isPathActive = menu.href && menu.href !== "/" ? pathname.startsWith(menu.href) : false;
              const activeSubItems = (menu.sub_items || [])
                .filter((s) => s.is_active)
                .sort((a, b) => a.sort_order - b.sort_order);

              return (
                <div
                  key={menu.id}
                  className="relative"
                  onMouseEnter={() => setActiveDropdownId(menu.id)}
                  onMouseLeave={() => setActiveDropdownId(null)}
                >
                  <button
                    onClick={() => setActiveDropdownId(isOpen ? null : menu.id)}
                    className={`flex items-center gap-1 min-[1400px]:gap-1.5 rounded-xl px-2 xl:px-3 2xl:px-3.5 py-2 2xl:py-2.5 text-[13px] xl:text-sm 2xl:text-[15px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isPathActive || (isExams && pathname.startsWith("/exams"))
                        ? "bg-white text-blue-700 shadow-xs border border-blue-200/80"
                        : "border border-transparent text-slate-700 hover:bg-white hover:text-blue-700 hover:shadow-2xs"
                    }`}
                  >
                    <NavigationIcon name={menu.icon} className="hidden min-[1400px]:block h-4 w-4 text-blue-600 shrink-0" />
                    <span>{menu.name}</span>
                    {menu.badge && (
                      <span className="hidden 2xl:inline rounded-full bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 uppercase tracking-wide shrink-0">
                        {menu.badge}
                      </span>
                    )}
                    <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${isOpen ? "rotate-180 text-blue-600" : ""}`} />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full pt-2.5 w-80 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="rounded-2xl border border-slate-200/90 bg-white/98 backdrop-blur-xl p-3 shadow-2xl shadow-slate-900/12 space-y-1.5 ring-1 ring-black/5">
                        {isExams ? (
                          <>
                            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 px-2.5">
                              <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">Select SSC Target Exam</span>
                              <Link href="/exams" onClick={() => setActiveDropdownId(null)} className="text-xs font-black text-blue-600 hover:text-blue-800 transition-colors">View All →</Link>
                            </div>
                            <div className="grid grid-cols-1 gap-1 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
                              {sscSubExams.map((subEx) => (
                                <Link
                                  key={subEx.slug}
                                  href={`/exams/${subEx.slug}`}
                                  onClick={() => setActiveDropdownId(null)}
                                  className="group flex items-center justify-between rounded-xl px-3.5 py-2.5 hover:bg-blue-50/90 border border-transparent hover:border-blue-100 transition-all"
                                >
                                  <div>
                                    <span className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                                      {subEx.name}
                                    </span>
                                    {subEx.desc && <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{subEx.desc}</p>}
                                  </div>
                                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                                </Link>
                              ))}
                            </div>
                          </>
                        ) : (
                          <div className="space-y-1">
                            {activeSubItems.map((sub) => (
                              <Link
                                key={sub.id}
                                href={sub.href}
                                target={sub.target || "_self"}
                                onClick={() => setActiveDropdownId(null)}
                                className="group flex items-center justify-between rounded-xl px-3.5 py-2.5 hover:bg-blue-50/70 border border-transparent hover:border-blue-100 transition-all"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="bg-slate-100 group-hover:bg-blue-100/80 p-2 rounded-xl text-slate-600 group-hover:text-blue-700 transition-colors">
                                    <NavigationIcon name={sub.icon} className="h-[18px] w-[18px]" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-sm font-bold text-slate-800 group-hover:text-blue-700">
                                        {sub.name}
                                      </span>
                                      {sub.badge && (
                                        <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded-full">
                                          {sub.badge}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                {sub.target === "_blank" && (
                                  <ExternalLink className="h-3.5 w-3.5 text-slate-300 group-hover:text-blue-600 shrink-0" />
                                )}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            // Direct Link Menu Item
            const isLinkActive = pathname === menu.href || (menu.href !== "/" && pathname.startsWith(menu.href || ""));
            const isPapersTab = menu.id === "papers" || menu.href === "/papers";

            return (
              <Link
                key={menu.id}
                href={menu.href || "#"}
                target={menu.target || "_self"}
                rel={menu.target === "_blank" ? "noopener noreferrer" : undefined}
                className={`flex items-center gap-1 min-[1400px]:gap-1.5 rounded-xl px-2 xl:px-3 2xl:px-3.5 py-2 2xl:py-2.5 text-[13px] xl:text-sm 2xl:text-[15px] font-bold whitespace-nowrap transition-all relative cursor-pointer ${
                  isLinkActive
                    ? isPapersTab
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-500/25 border border-blue-600"
                      : "bg-white text-blue-700 shadow-xs border border-blue-200/80"
                    : "border border-transparent text-slate-800 hover:bg-white hover:text-blue-700 hover:shadow-2xs"
                }`}
              >
                <NavigationIcon
                  name={menu.icon}
                  className={`hidden min-[1400px]:block h-4 w-4 shrink-0 ${isLinkActive && isPapersTab ? "text-white" : "text-blue-600"}`}
                />
                <span>{menu.name}</span>
                {menu.badge && (
                  <span
                    className={`hidden 2xl:inline rounded-full text-[10px] font-black px-1.5 py-0.5 uppercase tracking-wide shrink-0 ${
                      isPapersTab && isLinkActive
                        ? "bg-amber-400 text-slate-950"
                        : "bg-amber-100 text-amber-900 border border-amber-300"
                    }`}
                  >
                    {menu.badge}
                  </span>
                )}
                {menu.target === "_blank" && <ExternalLink className="h-3 w-3 text-slate-400" />}
              </Link>
            );
          })}
        </nav>

        {/* User Auth & Quick Action Controls */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {/* Global Quick Search Button (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-2 2xl:py-2.5 text-sm font-semibold text-slate-600 hover:text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50/70 transition-all shadow-2xs shrink-0 cursor-pointer"
            title="Global Search (Ctrl+K or /)"
          >
            <Search className="h-4 w-4 text-indigo-500" />
            <span className="hidden 2xl:inline">Search</span>
            <kbd className="hidden 2xl:inline rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-black text-slate-400">
              Ctrl K
            </kbd>
          </button>

          {mounted && user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 2xl:py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
                  pathname?.startsWith("/dashboard")
                    ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 rounded-xl border border-amber-300/90 bg-gradient-to-r from-amber-50 to-amber-100/90 px-3.5 py-2 2xl:py-2.5 text-sm font-black text-amber-900 hover:from-amber-100 hover:to-amber-200 transition-all shadow-2xs whitespace-nowrap"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-600" />
                  <span>Admin</span>
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="flex items-center justify-center rounded-xl border border-slate-200 p-2 2xl:p-2.5 text-rose-500 hover:bg-rose-50 hover:border-rose-200 transition-all cursor-pointer shadow-2xs"
                title="Log Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 px-4 py-2 2xl:py-2.5 text-sm font-black text-white shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" />
              <span>Login</span>
            </Link>
          )}
        </div>

        {/* Mobile Right Controls: Search + Account/Login + Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <button
            type="button"
            aria-label="Search SSCZone"
            onClick={() => {
              setMobileMenuOpen(false);
              setSearchOpen(true);
            }}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 active:scale-95 transition-all cursor-pointer"
          >
            <Search className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          </button>
          <Link
            href={mounted && user ? "/dashboard" : "/login"}
            onClick={() => setMobileMenuOpen(false)}
            aria-label={mounted && user ? "Account Dashboard" : "Login"}
            className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border active:scale-95 transition-all ${
              mounted && user
                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {mounted && user ? (
              <LayoutDashboard className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
            ) : (
              <LogIn className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
            )}
          </Link>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-800 touch-manipulation cursor-pointer active:scale-95 transition-all select-none shadow-xs border border-slate-200"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6 text-slate-900" /> : <Menu className="h-6 w-6 text-slate-900" />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU PANE */}
      {mobileMenuOpen && (
        <div className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-68px)] w-full overflow-y-auto bg-white/98 backdrop-blur-xl px-4 pt-4 pb-28 shadow-2xl lg:hidden animate-in slide-in-from-top-2 border-t border-slate-200 touch-manipulation">
          
          <div className="mb-3.5 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSearchOpen(true);
              }}
              className="flex items-center gap-2.5 w-full rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3.5 text-[15px] font-semibold text-slate-700 active:bg-indigo-100 touch-manipulation cursor-pointer text-left"
            >
              <Search className="h-5 w-5 text-indigo-600 shrink-0" />
              <span className="truncate">Search words, papers, questions, notes...</span>
            </button>
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/english"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center rounded-xl bg-[#120F2D] px-2 py-3 text-xs font-black text-white shadow-xs whitespace-nowrap"
              >
                English
              </Link>
              <Link
                href="/vocab"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center rounded-xl bg-indigo-600 px-2 py-3 text-xs font-black text-white shadow-xs whitespace-nowrap"
              >
                Daily Vocab
              </Link>
              <Link
                href="/current-affairs"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center rounded-xl bg-emerald-600 px-2 py-3 text-xs font-black text-white shadow-xs whitespace-nowrap"
              >
                Current Aff.
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 pb-4">
            {activeNavItems.map((menu) => {
              if (menu.is_dropdown) {
                const isExams = menu.id === "exams";
                const isOpen = Boolean(mobileOpenDropdowns[menu.id]);
                const activeSubItems = (menu.sub_items || [])
                  .filter((s) => s.is_active)
                  .sort((a, b) => a.sort_order - b.sort_order);

                return (
                  <div key={menu.id}>
                    <button 
                      type="button"
                      onClick={() => setMobileOpenDropdowns((prev) => ({ ...prev, [menu.id]: !prev[menu.id] }))}
                      className="flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-[15px] font-extrabold text-slate-800 hover:bg-slate-50 active:bg-slate-100 touch-manipulation cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-3">
                        <NavigationIcon name={menu.icon} className="h-5 w-5 text-blue-600" />
                        <span>{menu.name}</span>
                        {menu.badge && (
                          <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                            {menu.badge}
                          </span>
                        )}
                      </div>
                      <ChevronDown className={`h-5 w-5 text-slate-500 transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="ml-4 mt-1 border-l-2 border-blue-200 pl-2.5 space-y-1">
                        {isExams ? (
                          sscSubExams.map((subEx) => (
                            <Link
                              key={subEx.slug}
                              href={`/exams/${subEx.slug}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-bold text-slate-800 hover:bg-blue-50 active:bg-blue-100 hover:text-blue-700 touch-manipulation"
                            >
                              {subEx.name}
                            </Link>
                          ))
                        ) : (
                          activeSubItems.map((sub) => (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              target={sub.target || "_self"}
                              onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-bold text-slate-800 hover:bg-blue-50 active:bg-blue-100 hover:text-blue-700 touch-manipulation"
                            >
                              <div className="flex items-center gap-2.5">
                                <NavigationIcon name={sub.icon} className="h-[18px] w-[18px] text-slate-500" />
                                <span>{sub.name}</span>
                              </div>
                              {sub.badge && (
                                <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                                  {sub.badge}
                                </span>
                              )}
                            </Link>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={menu.id}
                  href={menu.href || "#"}
                  target={menu.target || "_self"}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-[15px] font-extrabold transition-all ${
                    menu.id === "papers"
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20 active:scale-95 mb-1"
                      : "text-slate-800 hover:bg-slate-50 active:bg-slate-100"
                  } touch-manipulation`}
                >
                  <div className="flex items-center gap-3">
                    <NavigationIcon
                      name={menu.icon}
                      className={`h-5 w-5 ${menu.id === "papers" ? "text-amber-300" : "text-blue-600"}`}
                    />
                    <span>{menu.name}</span>
                  </div>
                  {menu.badge && (
                    <span
                      className={`rounded-md text-[10px] font-black px-2 py-0.5 ${
                        menu.id === "papers"
                          ? "bg-amber-400 text-slate-950"
                          : "bg-amber-100 text-amber-900 border border-amber-300"
                      }`}
                    >
                      {menu.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Mobile App Download Quick Link */}
          <div className="pt-2 pb-2">
            <Link
              href="/download-app"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between w-full rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-3 text-sm font-black text-emerald-900 shadow-2xs"
            >
              <span className="flex items-center gap-2">
                <span>📱</span>
                <span>Get SSCZone App (Play Store)</span>
              </span>
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                PLAY
              </span>
            </Link>
          </div>

          {/* User Auth Section */}
          <div className="pt-3 border-t border-gray-200 space-y-2">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-100"
                >
                  <LayoutDashboard className="h-5 w-5 text-gray-500" />
                  User Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-black text-amber-800"
                  >
                    <ShieldCheck className="h-5 w-5 text-amber-600" />
                    Admin Control Center
                  </Link>
                )}
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-5 w-5" />
                  Log Out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-black text-white shadow-md"
              >
                <LogIn className="h-4 w-4" />
                Login / Sign Up
              </Link>
            )}
          </div>
        </div>
      )}

      {/* End Header */}
    </header>
    <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
