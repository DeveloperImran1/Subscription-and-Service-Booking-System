"use client";

import React, { useEffect, useState } from "react";
import { IBooking, ISlot } from "@/types";
import { ManagementTable } from "@/components/table/ManagementTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { CheckCircle2, Clock, Calendar, Wrench, ShieldCheck } from "lucide-react";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function StaffDashboardPage() {
  const [assignedBookings, setAssignedBookings] = useState<IBooking[]>([]);
  const [assignedSlots, setAssignedSlots] = useState<ISlot[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchStaffData();
  }, []);

  const fetchStaffData = async () => {
    setIsLoading(true);
    try {
      const [bookingsRes, slotsRes] = await Promise.all([
        clientFetch("/bookings"),
        clientFetch("/slots"),
      ]);

      const [bookingsData, slotsData] = await Promise.all([
        bookingsRes.json(),
        slotsRes.json(),
      ]);

      if (bookingsData.success) setAssignedBookings(bookingsData.data || []);
      if (slotsData.success) setAssignedSlots(slotsData.data || []);
    } catch {
      toast.error("Failed to load staff assignments");
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkCompleted = async (bookingId: string) => {
    try {
      const res = await clientFetch(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success("Job marked as COMPLETED!");
        fetchStaffData();
      } else {
        toast.error(data.message || "Failed to update status");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const columns = [
    {
      header: "Booking Code",
      accessor: (row: IBooking) => (
        <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded-md">
          {row.bookingCode}
        </span>
      ),
    },
    {
      header: "Customer",
      accessor: (row: IBooking) => (
        <div className="space-y-0.5">
          <span className="font-bold text-slate-900 block text-xs">
            {row.user?.name ||
              row.customer?.name ||
              row.user?.profile?.fullName ||
              row.customer?.profile?.fullName ||
              "Customer"}
          </span>
          <span className="text-[11px] text-slate-400">
            {row.user?.email || row.customer?.email}
          </span>
        </div>
      ),
    },
    {
      header: "Service",
      accessor: (row: IBooking) => (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Wrench className="h-3.5 w-3.5 text-blue-600" />
          <span>{row.service?.name}</span>
        </div>
      ),
    },
    {
      header: "Slot Schedule",
      accessor: (row: IBooking) => (
        <div className="text-xs space-y-0.5">
          <span className="text-slate-500 font-medium">
            {new Date(row.slot.date).toLocaleDateString()}
          </span>
          <span className="font-bold text-slate-900 block">
            {row.slot.startTime} - {row.slot.endTime}
          </span>
        </div>
      ),
    },
    {
      header: "Status",
      accessor: (row: IBooking) => (
        <Badge
          variant={
            row.status === "COMPLETED"
              ? "default"
              : row.status === "CONFIRMED"
              ? "success"
              : "secondary"
          }
          className="text-[10px]"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      header: "Actions",
      accessor: (row: IBooking) => (
        <div className="flex items-center justify-end">
          {row.status === "CONFIRMED" ? (
            <Button
              size="sm"
              onClick={() => handleMarkCompleted(row.id)}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8"
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              Complete Service
            </Button>
          ) : (
            <span className="text-xs text-slate-400 italic">No action needed</span>
          )}
        </div>
      ),
      className: "text-right",
    },
  ];

  const pendingCount = assignedBookings.filter((b) => b.status === "CONFIRMED").length;
  const completedCount = assignedBookings.filter((b) => b.status === "COMPLETED").length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Technician Field Portal
            </span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Staff Work Schedule
          </h1>
        </div>
        <Badge variant="secondary" className="px-3 py-1 font-bold text-xs">
          Role: Field Specialist
        </Badge>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-slate-200/80">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Assigned Jobs
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {assignedBookings.length}
                </h3>
              </div>
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pending Executions
                </p>
                <h3 className="text-2xl font-black text-amber-600 mt-1">{pendingCount}</h3>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <Clock className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Completed Services
                </p>
                <h3 className="text-2xl font-black text-emerald-600 mt-1">{completedCount}</h3>
              </div>
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bookings Queue Table */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Your Assigned Service Appointments</h2>
        <ManagementTable
          columns={columns}
          data={assignedBookings}
          isLoading={isLoading}
          searchKey="bookingCode"
          emptyMessage="No assigned service appointments found."
        />
      </div>
    </div>
  );
}
