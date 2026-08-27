"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sparkles, Menu, X, LogIn, ShieldCheck, User } from "lucide-react";
import { IUser } from "@/types";
import { clientFetch } from "@/services/clientFetch";
import { logoutUser } from "@/app/(auth)/_services/logout.service";
import { toast } from "sonner";

interface NavbarProps {
  user?: IUser | null;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user: initialUser, onLogout }) => {
  const [currentUser, setCurrentUser] = useState<IUser | null>(initialUser || null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const fetchAuthUser = async () => {
    try {
      const res = await clientFetch("/auth/me");
      const data = await res.json();
      if (data.success && data.data) {
        setCurrentUser(data.data);
      } else {
        setCurrentUser(null);
      }
    } catch {
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    if (initialUser) {
      setCurrentUser(initialUser);
    } else {
      fetchAuthUser();
    }
  }, [initialUser, pathname]);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Services", href: "/services" },
    { name: "Subscription Plans", href: "/plans" },
  ];

  const getDashboardLink = () => {
    if (!currentUser) return "/login";
    if (currentUser.role === "ADMIN") return "/admin/dashboard";
    if (currentUser.role === "STAFF") return "/staff/dashboard";
    return "/customer/dashboard";
  };

  const handleLogout = async () => {
    try {
      // 1. Call backend logout
      try {
        await clientFetch("/auth/logout", { method: "POST" });
      } catch {}

      // 2. Clear client-side token storage & cookies
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("auth_token");
        localStorage.removeItem("userRole");
        document.cookie = "auth_token=; Max-Age=0; path=/;";
        document.cookie = "userRole=; Max-Age=0; path=/;";
        document.cookie = "accessToken=; Max-Age=0; path=/;";
      }

      // 3. Call Server Action to delete Next.js HTTP-only cookies
      if (onLogout) {
        onLogout();
      } else {
        await logoutUser();
      }

      setCurrentUser(null);
      toast.success("Logged out successfully");

      startTransition(() => {
        router.push("/login");
        router.refresh();
      });
    } catch {
      setCurrentUser(null);
      router.push("/login");
    }
  };

  const activeUser = currentUser;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md group-hover:scale-105 transition-transform">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-tight text-slate-900 leading-none">
              Servi<span className="text-blue-600">Sync</span>
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
              Subscription & Booking
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-semibold transition-colors ${
                  isActive
                    ? "text-blue-600 font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Right CTA */}
        <div className="hidden md:flex items-center gap-3">
          {activeUser ? (
            <div className="flex items-center gap-3">
              <Link href={getDashboardLink()}>
                <Button variant="outline" className="rounded-xl font-bold border-slate-200 text-xs h-9">
                  {activeUser.role === "ADMIN" ? (
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
                  ) : (
                    <User className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  )}
                  Dashboard ({activeUser.role})
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                disabled={isPending}
                onClick={handleLogout}
                className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-semibold"
              >
                Logout
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" className="rounded-xl font-semibold text-slate-700 text-xs">
                  <LogIn className="mr-2 h-4 w-4" />
                  Log In
                </Button>
              </Link>
              <Link href="/register">
                <Button className="rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm text-xs">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-slate-700"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-600"
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
            {activeUser ? (
              <>
                <Link href={getDashboardLink()} onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-blue-600 text-white font-semibold">
                    Go to Dashboard ({activeUser.role})
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  disabled={isPending}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-rose-600 font-semibold"
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full font-semibold">
                    Log In
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-blue-600 text-white font-semibold">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
