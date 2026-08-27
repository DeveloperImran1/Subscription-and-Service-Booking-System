"use client";

import React, { useState, useEffect } from "react";
import { IService, ISlot, ISubscription } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Clock,
  Zap,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { clientFetch } from "@/services/clientFetch";

interface BookingModalProps {
  service: IService | null;
  isOpen: boolean;
  onClose: () => void;
  activeSubscription?: ISubscription | null;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  service,
  isOpen,
  onClose,
  activeSubscription,
}) => {
  const router = useRouter();
  const [slots, setSlots] = useState<ISlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [bookingType, setBookingType] = useState<"SUBSCRIPTION" | "ONE_TIME">("ONE_TIME");
  const [isLoadingSlots, setIsLoadingSlots] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Check if subscription has credits and includes this service
  const hasCredits = activeSubscription && activeSubscription.remainingCredits > 0;
  const isServiceInPlan =
    activeSubscription?.plan?.planServices?.some((ps) => ps.serviceId === service?.id) || false;
  const canUseSubscription = hasCredits && isServiceInPlan;

  useEffect(() => {
    if (isOpen && service) {
      fetchAvailableSlots(service.id);
      if (canUseSubscription) {
        setBookingType("SUBSCRIPTION");
      } else {
        setBookingType("ONE_TIME");
      }
    }
  }, [isOpen, service, canUseSubscription]);

  const fetchAvailableSlots = async (serviceId: string) => {
    setIsLoadingSlots(true);
    try {
      const res = await clientFetch(`/slots?serviceId=${serviceId}&isActive=true`);
      const data = await res.json();
      let availableList: ISlot[] = [];
      if (data.success && Array.isArray(data.data)) {
        availableList = data.data.filter((s: ISlot) => s.bookedCount < s.capacity);
      } else if (service?.slots && Array.isArray(service.slots)) {
        availableList = service.slots.filter((s: ISlot) => s.bookedCount < s.capacity);
      }

      setSlots(availableList);
      if (availableList.length > 0) {
        setSelectedSlotId(availableList[0].id);
      }
    } catch {
      if (service?.slots && Array.isArray(service.slots)) {
        const availableList = service.slots.filter((s: ISlot) => s.bookedCount < s.capacity);
        setSlots(availableList);
        if (availableList.length > 0) setSelectedSlotId(availableList[0].id);
      } else {
        toast.error("Failed to load available slots");
      }
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleCreateBooking = async () => {
    if (!selectedSlotId || !service) {
      toast.error("Please select an available time slot");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Post to booking API
      const bookingRes = await clientFetch("/bookings", {
        method: "POST",
        body: JSON.stringify({
          serviceId: service.id,
          slotId: selectedSlotId,
          bookingType,
          subscriptionId: bookingType === "SUBSCRIPTION" ? activeSubscription?.id : undefined,
          userSubscriptionId: bookingType === "SUBSCRIPTION" ? activeSubscription?.id : undefined,
        }),
      });

      const bookingResult = await bookingRes.json();

      if (!bookingResult.success) {
        toast.error(bookingResult.message || "Booking failed.");
        setIsSubmitting(false);
        return;
      }

      const createdBooking = bookingResult.data;

      // 2. If ONE_TIME, process mock payment immediately
      if (bookingType === "ONE_TIME") {
        const payRes = await clientFetch("/payments/process", {
          method: "POST",
          body: JSON.stringify({
            bookingId: createdBooking.id,
            paymentMethod: "MOCK_INSTANT_CARD",
          }),
        });
        const payResult = await payRes.json();
        if (payResult.success) {
          toast.success("Payment completed & Booking Confirmed!");
        }
      } else {
        toast.success("1 Service Credit deducted & Booking Confirmed!");
      }

      onClose();
      router.push("/customer/my-bookings");
      router.refresh();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!service) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl p-6 rounded-3xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-xl font-bold text-slate-900">
            Book Service: {service.name}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Select an available time slot and choose your payment method.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Service Summary Banner */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Service Duration
              </span>
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <Clock className="h-4 w-4 text-blue-600" />
                <span>{service.durationMin} Minutes</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Standard Price
              </span>
              <span className="text-lg font-black text-slate-900">
                {formatPrice(service.price)}
              </span>
            </div>
          </div>

          {/* Booking Method Selection */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Select Booking & Payment Method
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Subscription Option */}
              <button
                type="button"
                onClick={() => canUseSubscription && setBookingType("SUBSCRIPTION")}
                disabled={!canUseSubscription}
                className={`p-4 rounded-2xl border-2 text-left transition-all relative ${
                  bookingType === "SUBSCRIPTION"
                    ? "border-blue-600 bg-blue-50/50 shadow-xs"
                    : canUseSubscription
                    ? "border-slate-200 hover:border-slate-300 bg-white"
                    : "border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Zap className="h-4 w-4 text-blue-600" />
                  <span className="font-bold text-sm text-slate-900">Use Subscription</span>
                </div>
                <p className="text-xs text-slate-500">
                  {canUseSubscription
                    ? `Available: ${activeSubscription?.remainingCredits} Credits`
                    : "No eligible plan credits"}
                </p>
                {bookingType === "SUBSCRIPTION" && (
                  <CheckCircle2 className="h-4 w-4 text-blue-600 absolute top-3 right-3" />
                )}
              </button>

              {/* One-Time Payment Option */}
              <button
                type="button"
                onClick={() => setBookingType("ONE_TIME")}
                className={`p-4 rounded-2xl border-2 text-left transition-all relative ${
                  bookingType === "ONE_TIME"
                    ? "border-blue-600 bg-blue-50/50 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <CreditCard className="h-4 w-4 text-indigo-600" />
                  <span className="font-bold text-sm text-slate-900">One-Time Payment</span>
                </div>
                <p className="text-xs text-slate-500">
                  Pay {formatPrice(service.price)} via Mock Gateway
                </p>
                {bookingType === "ONE_TIME" && (
                  <CheckCircle2 className="h-4 w-4 text-blue-600 absolute top-3 right-3" />
                )}
              </button>
            </div>
          </div>

          {/* Slot Picker */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Available Slots (Concurrency Protected)
            </label>

            {isLoadingSlots ? (
              <div className="flex items-center justify-center py-8 text-slate-400 gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                <span className="text-sm font-medium">Checking live slot availability...</span>
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/50 p-6 text-center space-y-1">
                <AlertCircle className="h-6 w-6 text-amber-600 mx-auto" />
                <p className="text-sm font-bold text-amber-900">No open slots available right now</p>
                <p className="text-xs text-amber-700">Please check back later as staff adds new schedules.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-1">
                {slots.map((slot) => {
                  const isSelected = selectedSlotId === slot.id;
                  const availableSeats = slot.capacity - slot.bookedCount;
                  const formattedDate = new Date(slot.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isSelected
                          ? "border-blue-600 bg-blue-50/75 ring-2 ring-blue-600/20 font-bold"
                          : "border-slate-200 hover:bg-slate-50 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500 font-medium">{formattedDate}</span>
                        <Badge variant="success" className="text-[10px] px-1.5 py-0">
                          {availableSeats} {availableSeats === 1 ? "seat" : "seats"} left
                        </Badge>
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {slot.startTime} - {slot.endTime}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Button */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting} className="rounded-xl">
              Cancel
            </Button>
            <Button
              onClick={handleCreateBooking}
              disabled={slots.length === 0 || !selectedSlotId || isSubmitting}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 shadow-md shadow-blue-500/20"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Securing Slot...
                </>
              ) : bookingType === "SUBSCRIPTION" ? (
                "Confirm (1 Credit)"
              ) : (
                `Pay ${formatPrice(service.price)} & Confirm`
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
