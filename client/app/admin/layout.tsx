"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { decryptData, encryptData, useAuth } from "@/hooks/user-auth";
import { ADMIN_CRM_NAV, AdminNavItem } from "./config/admin-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function renderNavIcon(name: AdminNavItem["iconName"], className = "w-4 h-4") {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={className} />;
    case "orders":
      return <Package className={className} />;
    case "drivers":
      return <Truck className={className} />;
    case "warehouse":
      return <Warehouse className={className} />;
    case "customers":
      return <UserCheck className={className} />;
    case "cod":
      return <CreditCard className={className} />;
    case "users":
      return <Users className={className} />;
    case "settings":
      return <Settings className={className} />;
  }
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { refreshAccessToken, logoutSession } = useAuth();

  const [authState, setAuthState] = useState<
    "checking" | "authorized" | "forbidden"
  >("checking");
  const [adminProfile, setAdminProfile] = useState<{
    full_name: string;
    email: string;
    role: string;
    avatar_url: string;
  } | null>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    let active = true;

    const verifyAdminAccess = async () => {
      try {
        const readToken = () => {
          if (typeof window === "undefined") return "";
          const enc = localStorage.getItem("token");
          return enc ? decryptData(enc) : "";
        };

        const doFetch = (token: string) =>
          fetch(`${API_URL}/api/admin/me`, {
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });

        let token = readToken();
        if (!token) {
          if (active) router.replace("/auth");
          return;
        }

        let res = await doFetch(token);

        if (res.status === 401) {
          let fresh: string | null = null;
          if (typeof refreshAccessToken === "function") {
            fresh = await refreshAccessToken();
          }
          if (!fresh) {
            const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
            });
            if (refreshRes.ok) {
              const refreshData = await refreshRes.json();
              fresh = refreshData?.accessToken || refreshData?.token || null;
            }
          }

          if (!fresh) {
            logoutSession?.();
            if (active) router.replace("/auth");
            return;
          }

          const enc = encryptData(fresh);
          if (enc && typeof window !== "undefined") {
            localStorage.setItem("token", enc);
          }
          res = await doFetch(fresh);
        }

        if (res.status === 403) {
          if (active) {
            setAuthState("forbidden");
            toast.error(
              "Tài khoản của bạn không có quyền truy cập trang quản trị!",
            );
          }
          return;
        }

        if (!res.ok) {
          if (active) router.replace("/");
          return;
        }

        const data = await res.json();

        if (active) {
          setAdminProfile({
            full_name: data?.user?.full_name || "Quản trị viên",
            email: data?.user?.email || "",
            role: data?.user?.role || "admin",
            avatar_url: data?.user?.avatar_url,
          });
          setAuthState("authorized");
        }
      } catch {
        if (active) setAuthState("forbidden");
      }
    };

    verifyAdminAccess();
    return () => {
      active = false;
    };
  }, [logoutSession, refreshAccessToken, router]);

  const currentPageTitle = useMemo(() => {
    for (const group of ADMIN_CRM_NAV) {
      for (const item of group.items) {
        if (
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href)
        ) {
          return item.label;
        }
      }
    }
    return "Quản trị hệ thống";
  }, [pathname]);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const keyword = quickSearch.trim();
    if (!keyword) return;
    router.push(`/admin/orders?q=${encodeURIComponent(keyword)}`);
  };

  const handleLogout = () => {
    logoutSession?.();
  };

  if (authState === "checking") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-700 p-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-semibold">
          Đang tải không gian quản trị CRM...
        </p>
      </div>
    );
  }
  if (authState === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Truy cập bị từ chối (403)
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Khu vực này chỉ dành cho tài khoản quản trị viên (
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              admin
            </code>
            ).
          </p>
          <button
            type="button"
            onClick={() => router.replace("/")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay về trang chủ
          </button>
        </div>
      </div>
    );
  }

  const renderSidebar = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-slate-950 text-slate-200 select-none">
        {/* Brand Header */}
        <div>
          <div
            className={`flex items-center border-b border-slate-800/80 px-4 h-16 ${
              isCompact ? "justify-center" : "justify-between"
            }`}
          >
            <Link href="/admin" className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <p className="text-sm font-bold tracking-tight text-white truncate">
                    Logistix CRM
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Operations & Dispatch
                  </p>
                </div>
              )}
            </Link>

            {!isMobile && !isCompact && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Thu gọn sidebar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
          </div>

          {!isMobile && isCompact && (
            <div className="flex justify-center pt-3">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                title="Mở rộng sidebar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* CRM Nav Groups */}
          <div className="px-3 py-4 space-y-5 overflow-y-auto max-h-[calc(100vh-11rem)]">
            {ADMIN_CRM_NAV.map((group) => (
              <div key={group.groupTitle}>
                {!isCompact ? (
                  <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {group.groupTitle}
                  </p>
                ) : (
                  <div className="mx-3 my-2 border-t border-slate-800/80" />
                )}

                <nav className="space-y-1">
                  {group.items.map((item) => {
                    const isActive =
                      item.href === "/admin"
                        ? pathname === "/admin"
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={isCompact ? item.label : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`group flex items-center rounded-xl text-sm font-medium transition ${
                          isCompact
                            ? "justify-center px-2 py-2.5"
                            : "justify-between px-3 py-2.5"
                        } ${
                          isActive
                            ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                            : "text-slate-400 hover:bg-slate-900 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className={
                              isActive
                                ? "text-white"
                                : "text-slate-400 group-hover:text-blue-400 transition-colors"
                            }
                          >
                            {renderNavIcon(item.iconName)}
                          </span>
                          {!isCompact && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>

                        {!isCompact && item.badge && (
                          <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Profile & Back to Customer App */}
        <div className="border-t border-slate-800/80 p-3 space-y-2">
          {!isCompact && adminProfile && (
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-900/90 px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-bold text-blue-400 border border-blue-500/30">
                <Avatar className="h-8 w-8 shrink-0 rounded-lg">
                  <AvatarImage
                    src={adminProfile?.avatar_url || "/default-avatar.png"}
                    alt={adminProfile?.full_name || "Admin"}
                    className="object-cover"
                  />
                  <AvatarFallback className="rounded-lg bg-blue-600/20 text-xs font-bold text-blue-400">
                    {(adminProfile?.full_name || "A").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {adminProfile.full_name}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {adminProfile.email || "Administrator"}
                </p>
              </div>
            </div>
          )}

          <div className={`flex gap-1.5 ${isCompact ? "flex-col" : ""}`}>
            <Link
              href="/"
              title="Về cổng khách hàng"
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition`}
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              {!isCompact && <span>Cổng khách</span>}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-950/50 hover:border-rose-800/60 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 flex">
      {/* Desktop CRM Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? "w-20" : "w-72"
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-3 z-20 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Đóng menu"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main CRM Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Mở menu quản trị"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <span>CRM</span>
                <span>/</span>
                <span className="text-slate-600 font-medium truncate">
                  {currentPageTitle}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {currentPageTitle}
              </h1>
            </div>
          </div>

          {/* Global Quick Order Search */}
          <form
            onSubmit={handleQuickSearchSubmit}
            className="hidden sm:flex items-center w-full max-w-xs md:max-w-sm relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Tìm nhanh mã vận đơn, SĐT khách..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none transition"
            />
          </form>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
