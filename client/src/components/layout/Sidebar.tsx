"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserRole, IUser } from "@/types";
import {
  LayoutDashboard,
  Layers,
  Wrench,
  CreditCard,
  Clock,
  CalendarDays,
  History,
  ShieldCheck,
  UserCheck,
  User,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { clientFetch } from "@/services/clientFetch";
import { logoutUser } from "@/app/(auth)/_services/logout.service";
import { toast } from "sonner";

interface SidebarProps {
  role?: UserRole;
  userEmail?: string;
  userName?: string;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role: initialRole,
  userEmail: initialEmail,
  userName: initialName,
  onLogout,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<IUser | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    clientFetch("/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setUser(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const inferredRole: UserRole =
    initialRole ||
    user?.role ||
    (pathname.startsWith("/admin")
      ? "ADMIN"
      : pathname.startsWith("/staff")
      ? "STAFF"
      : "CUSTOMER");

  const email = initialEmail || user?.email || "";
  const name = initialName || user?.profile?.fullName || user?.name || "User";

  const adminLinks = [
    { name: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Categories", href: "/admin/categories", icon: Layers },
    { name: "Services", href: "/admin/services", icon: Wrench },
    { name: "Subscription Plans", href: "/admin/plans", icon: CreditCard },
    { name: "Service Slots", href: "/admin/slots", icon: Clock },
    { name: "All Bookings", href: "/admin/bookings", icon: CalendarDays },
    { name: "Activity Logs", href: "/admin/logs", icon: History },
  ];

  const staffLinks = [
    { name: "Staff Dashboard", href: "/staff/dashboard", icon: LayoutDashboard },
  ];

  const customerLinks = [
    { name: "My Dashboard", href: "/customer/dashboard", icon: LayoutDashboard },
    { name: "My Bookings", href: "/customer/my-bookings", icon: CalendarDays },
    { name: "My Subscriptions", href: "/customer/subscriptions", icon: CreditCard },
    { name: "Explore Services", href: "/services", icon: Wrench },
  ];

  const links =
    inferredRole === "ADMIN" ? adminLinks : inferredRole === "STAFF" ? staffLinks : customerLinks;

  const handleLogout = async () => {
    try {
      try {
        await clientFetch("/auth/logout", { method: "POST" });
      } catch {}

      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("auth_token");
        localStorage.removeItem("userRole");
        document.cookie = "auth_token=; Max-Age=0; path=/;";
        document.cookie = "userRole=; Max-Age=0; path=/;";
        document.cookie = "accessToken=; Max-Age=0; path=/;";
      }

      if (onLogout) {
        onLogout();
      } else {
        await logoutUser();
      }

      toast.success("Logged out successfully");

      startTransition(() => {
        router.push("/login");
        router.refresh();
      });
    } catch {
      router.push("/login");
    }
  };

  return (
    <aside className="w-64 border-r border-slate-200/80 bg-white min-h-screen flex flex-col justify-between p-4 shrink-0 shadow-xs">
      <div className="space-y-4">
        {/* Navigation Category Label (No duplicate logo) */}
        <div className="px-3 pt-1 pb-2 border-b border-slate-100 flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
            {inferredRole} Menu
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
            Active Portal
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? "bg-blue-50 text-blue-600 shadow-xs"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-blue-600" : "text-slate-400"
                  }`}
                />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile Badge & Logout */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 font-bold shrink-0">
            {inferredRole === "ADMIN" ? (
              <ShieldCheck className="h-4 w-4 text-blue-600" />
            ) : inferredRole === "STAFF" ? (
              <UserCheck className="h-4 w-4 text-emerald-600" />
            ) : (
              <User className="h-4 w-4 text-indigo-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">{name}</p>
            <p className="text-[11px] text-slate-400 truncate">{email}</p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={handleLogout}
          className="w-full rounded-xl text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-slate-200 justify-start"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Log Out
        </Button>
      </div>
    </aside>
  );
};
