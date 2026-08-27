"use client";

import React, { useEffect, useState } from "react";
import { IAdminDashboardMeta } from "@/types";
import { StatCard } from "@/components/cards/StatCard";
import {
  DynamicBookingsBarChart,
  DynamicStatusPieChart,
} from "@/components/charts/DynamicCharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Activity } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  const [meta, setMeta] = useState<IAdminDashboardMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchMeta();
  }, []);

  const fetchMeta = async () => {
    try {
      const res = await clientFetch("/meta");
      const data = await res.json();
      if (data.success) {
        setMeta(data.data);
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !meta) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-black text-slate-900">Admin Command Center</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live System Telemetry
            </span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Administrator Dashboard
          </h1>
        </div>
        <Badge variant="secondary" className="px-3 py-1 font-bold text-xs">
          Role: Super Admin
        </Badge>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Customers"
          value={meta.totalCustomers}
          iconName="Users"
          description="Registered platform users"
          iconBgColor="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Active Subscriptions"
          value={meta.activeSubscriptions}
          iconName="CreditCard"
          description="Recurring active plans"
          iconBgColor="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          title="Today's Bookings"
          value={meta.todayBookingsCount}
          iconName="CalendarCheck"
          description={`Total all-time: ${meta.totalBookingsCount}`}
          iconBgColor="bg-purple-50"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Today's Revenue"
          value={formatPrice(meta.todayRevenue)}
          iconName="DollarSign"
          description={`Total: ${formatPrice(meta.totalRevenue)}`}
          iconBgColor="bg-amber-50"
          iconColor="text-amber-600"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
        <DynamicBookingsBarChart data={meta.barChartData} />
        <DynamicStatusPieChart data={meta.pieChartData} />
      </div>

      {/* Tables & Feed Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings */}
        <Card className="border-slate-200/80">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">Recent Service Bookings</CardTitle>
            <CardDescription>Latest customer reservations and mock checkout statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {meta.recentBookings.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No bookings recorded yet</p>
            ) : (
              <div className="space-y-3">
                {meta.recentBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{b.bookingCode}</span>
                        <Badge
                          variant={
                            b.status === "CONFIRMED"
                              ? "success"
                              : b.status === "COMPLETED"
                              ? "default"
                              : b.status === "CANCELLED"
                              ? "destructive"
                              : "warning"
                          }
                          className="text-[10px] px-1.5 py-0"
                        >
                          {b.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 font-medium">{b.service.name}</p>
                    </div>

                    <div className="text-right text-xs">
                      <span className="font-bold text-slate-900 block">
                        {b.bookingType === "SUBSCRIPTION" ? "1 Credit" : formatPrice(b.price)}
                      </span>
                      <span className="text-slate-400">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Log Feed */}
        <Card className="border-slate-200/80">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">Audit Trail Activity Feed</CardTitle>
            <CardDescription>Real-time system events, registrations, & refunds</CardDescription>
          </CardHeader>
          <CardContent>
            {meta.recentActivityLogs.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No activity logged yet</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {meta.recentActivityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/50"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 shrink-0 mt-0.5">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-900 leading-snug">
                        {log.description}
                      </p>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
