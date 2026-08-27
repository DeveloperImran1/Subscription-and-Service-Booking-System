"use client";

import React, { useEffect, useState } from "react";
import { IBooking } from "@/types";
import { ManagementTable } from "@/components/table/ManagementTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Clock, Calendar, AlertCircle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const fetchMyBookings = async () => {
    setIsLoading(true);
    try {
      const res = await clientFetch("/bookings/my-bookings");
      const data = await res.json();
      if (data.success) setBookings(data.data || []);
    } catch {
      toast.error("Failed to load your bookings");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelBooking = async (booking: IBooking) => {
    const isSub = booking.bookingType === "SUBSCRIPTION";
    const confirmMsg = isSub
      ? `Are you sure you want to cancel booking ${booking.bookingCode}? 1 Subscription credit will be immediately restored to your account.`
      : `Are you sure you want to cancel booking ${booking.bookingCode}? A full mock refund of ${formatPrice(
          booking.price
        )} will be credited back.`;

    if (!confirm(confirmMsg)) return;

    try {
      const res = await clientFetch(`/bookings/${booking.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();

      if (data.success) {
        toast.success(
          isSub
            ? "Booking cancelled & 1 service credit restored!"
            : "Booking cancelled & refund processed!"
        );
        fetchMyBookings();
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
      header: "Service",
      accessor: (row: IBooking) => (
        <div className="space-y-0.5">
          <span className="font-bold text-slate-900 block text-xs">{row.service?.name}</span>
          <span className="text-[11px] text-slate-400">{row.service?.durationMin} min duration</span>
        </div>
      ),
    },
    {
      header: "Appointment Time",
      accessor: (row: IBooking) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center gap-1 text-slate-500 font-medium">
            <Calendar className="h-3.5 w-3.5" />
            <span>{new Date(row.slot.date).toLocaleDateString()}</span>
          </div>
          <span className="font-bold text-slate-900 block">
            {row.slot.startTime} - {row.slot.endTime}
          </span>
        </div>
      ),
    },
    {
      header: "Payment / Method",
      accessor: (row: IBooking) => (
        <Badge variant={row.bookingType === "SUBSCRIPTION" ? "secondary" : "outline"} className="text-[10px]">
          {row.bookingType === "SUBSCRIPTION" ? "Plan Credit" : formatPrice(row.price)}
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
        <div className="flex items-center justify-end">
          {row.status !== "CANCELLED" && row.status !== "COMPLETED" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleCancelBooking(row)}
              className="text-xs h-7 rounded-lg text-red-600 border-red-200 hover:bg-red-50 font-semibold"
            >
              Cancel & Restore
            </Button>
          ) : (
            <span className="text-xs text-slate-400 italic">No action</span>
          )}
        </div>
      ),
      className: "text-right",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Booking History</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View all scheduled appointments and manage instant atomic cancellations
        </p>
      </div>

      <ManagementTable
        columns={columns}
        data={bookings}
        isLoading={isLoading}
        searchKey="bookingCode"
        emptyMessage="You haven't made any bookings yet."
      />
    </div>
  );
}
