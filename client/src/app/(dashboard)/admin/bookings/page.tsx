"use client";

import React, { useEffect, useState } from "react";
import { IBooking } from "@/types";
import { ManagementTable } from "@/components/table/ManagementTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Clock, Ban, CheckCircle2, RotateCcw } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>("");

  useEffect(() => {
    fetchBookings();
  }, [statusFilter]);

  const fetchBookings = async () => {
    setIsLoading(true);
    try {
      const url = statusFilter
        ? `/bookings?status=${statusFilter}`
        : "/bookings";
      const res = await clientFetch(url);
      const data = await res.json();
      if (data.success) setBookings(data.data || []);
    } catch {
      toast.error("Failed to load bookings");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (bookingId: string, newStatus: string) => {
    try {
      const res = await clientFetch(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(`Booking status changed to ${newStatus}`);
        fetchBookings();
      } else {
        toast.error(data.message || "Failed to update booking status");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const handleCancelBooking = async (booking: IBooking) => {
    if (!confirm(`Cancel booking ${booking.bookingCode}? If subscription, 1 credit will be restored. If one-time, refund will be logged.`))
      return;

    try {
      const res = await clientFetch(`/bookings/${booking.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();

      if (data.success) {
        toast.success("Booking cancelled & atomic rollback processed!");
        fetchBookings();
      } else {
        toast.error(data.message || "Failed to cancel booking");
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
        <span className="font-semibold text-xs text-slate-800">{row.service?.name}</span>
      ),
    },
    {
      header: "Scheduled Window",
      accessor: (row: IBooking) => (
        <div className="text-xs space-y-0.5">
          <span className="text-slate-600 block">
            {new Date(row.slot.date).toLocaleDateString()}
          </span>
          <span className="font-bold text-slate-900">
            {row.slot.startTime} - {row.slot.endTime}
          </span>
        </div>
      ),
    },
    {
      header: "Method",
      accessor: (row: IBooking) => (
        <Badge variant={row.bookingType === "SUBSCRIPTION" ? "secondary" : "outline"} className="text-[10px]">
          {row.bookingType === "SUBSCRIPTION" ? "Credit" : formatPrice(row.price)}
        </Badge>
      ),
    },
    {
      header: "Status",
      accessor: (row: IBooking) => (
        <Badge
          variant={
            row.status === "CONFIRMED"
              ? "success"
              : row.status === "COMPLETED"
              ? "default"
              : row.status === "CANCELLED"
              ? "destructive"
              : "warning"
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
        <div className="flex items-center justify-end gap-1.5">
          {row.status === "PENDING" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleUpdateStatus(row.id, "CONFIRMED")}
              className="text-xs h-7 rounded-lg text-emerald-600 border-emerald-200"
            >
              Confirm
            </Button>
          )}

          {row.status === "CONFIRMED" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleUpdateStatus(row.id, "COMPLETED")}
              className="text-xs h-7 rounded-lg text-blue-600 border-blue-200"
            >
              Complete
            </Button>
          )}

          {row.status !== "CANCELLED" && row.status !== "COMPLETED" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleCancelBooking(row)}
              className="text-xs h-7 rounded-lg text-red-600 hover:bg-red-50"
            >
              Cancel
            </Button>
          )}
        </div>
      ),
      className: "text-right",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Bookings & Reservations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor real-time appointments, payment statuses, and trigger atomic refunds
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
      </div>

      <ManagementTable
        columns={columns}
        data={bookings}
        isLoading={isLoading}
        searchKey="bookingCode"
        emptyMessage="No bookings matching the criteria."
      />
    </div>
  );
}
