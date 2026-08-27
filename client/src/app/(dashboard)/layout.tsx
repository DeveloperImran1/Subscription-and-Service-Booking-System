import React from "react";
import { serverFetch } from "@/services/http";
import { Sidebar } from "@/components/layout/Sidebar";
import { logoutUser } from "../(auth)/_services/logout.service";
import { redirect } from "next/navigation";
import { IUser } from "@/types";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user: IUser | null = null;
  try {
    const res = await serverFetch.get("/auth/me");
    const data = await res.json();
    if (data.success) {
      user = data.data;
    }
  } catch {}

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        role={user.role}
        userEmail={user.email}
        userName={user.profile?.fullName}
        onLogout={logoutUser}
      />
      <main className="flex-1 p-6 sm:p-8 lg:p-10 max-w-7xl mx-auto w-full overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
