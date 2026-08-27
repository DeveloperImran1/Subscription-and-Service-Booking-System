"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@/types";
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
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  role: UserRole;
  userEmail: string;
  userName?: string;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  userEmail,
  userName,
  onLogout,
}) => {
  const pathname = usePathname();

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
    role === "ADMIN" ? adminLinks : role === "STAFF" ? staffLinks : customerLinks;

  return (
    <aside className="w-64 border-r border-slate-200/80 bg-white min-h-screen flex flex-col justify-between p-4 shrink-0 shadow-xs">
      <div className="space-y-6">
        {/* Brand */}
        {/* <Link href="/" className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-bold shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-black tracking-tight text-slate-900 leading-none">
              Servi<span className="text-blue-600">Sync</span>
            </span>
            <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400">
              {role} Portal
            </span>
          </div>
        </Link> */}

        {/* Navigation Links */}
        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-blue-600 text-white shadow-xs font-bold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile Card & Logout */}
      <div className="border-t border-slate-100 pt-4 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-bold border border-slate-200">
            {role === "ADMIN" ? (
              <ShieldCheck className="h-5 w-5 text-purple-600" />
            ) : role === "STAFF" ? (
              <UserCheck className="h-5 w-5 text-emerald-600" />
            ) : (
              <User className="h-5 w-5 text-blue-600" />
            )}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-sm font-bold text-slate-900 truncate">
              {userName || userEmail.split("@")[0]}
            </span>
            <span className="text-xs text-slate-400 truncate">{userEmail}</span>
          </div>
        </div>

        {onLogout && (
          <Button
            variant="outline"
            size="sm"
            onClick={onLogout}
            className="w-full rounded-lg text-xs font-semibold text-rose-600 border-rose-200 hover:bg-rose-50"
          >
            <LogOut className="mr-2 h-3.5 w-3.5" />
            Log Out
          </Button>
        )}
      </div>
    </aside>
  );
};
