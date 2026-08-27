"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IBooking, IService, ISubscription } from "@/types";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { BookingModal } from "@/components/dialogs/BookingModal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Zap,
  CalendarCheck,
  CreditCard,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function CustomerDashboardPage() {
  const [activeSubscription, setActiveSubscription] = useState<ISubscription | null>(null);
  const [recentBookings, setRecentBookings] = useState<IBooking[]>([]);
  const [recommendedServices, setRecommendedServices] = useState<IService[]>([]);
  const [selectedService, setSelectedService] = useState<IService | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCustomerData();
  }, []);

  const fetchCustomerData = async () => {
    setIsLoading(true);
    try {
      const [subRes, bookingsRes, servicesRes] = await Promise.all([
        clientFetch("/subscriptions/my-active-subscription"),
        clientFetch("/bookings/my-bookings?limit=3"),
        clientFetch("/services?status=ACTIVE&limit=3"),
      ]);

      const [subData, bookingsData, servicesData] = await Promise.all([
        subRes.json(),
        bookingsRes.json(),
        servicesRes.json(),
      ]);

      if (subData.success) setActiveSubscription(subData.data);
      if (bookingsData.success) setRecentBookings(bookingsData.data || []);
      if (servicesData.success) setRecommendedServices(servicesData.data || []);
    } catch {
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-2 w-2 rounded-full bg-blue-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Customer Hub
            </span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            My Account & Subscriptions
          </h1>
        </div>
        <Link href="/services">
          <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs">
            Book New Service
          </Button>
        </Link>
      </div>

      {/* Subscription Status Card */}
      {activeSubscription ? (
        <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 p-6 sm:p-8 text-white shadow-lg shadow-blue-500/15">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-xs px-3 py-0.5 text-xs font-bold text-white">
                <Zap className="h-3.5 w-3.5 text-amber-300" />
                <span>Active Recurring Membership</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                {activeSubscription.plan?.name}
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
                Enjoy hassle-free home maintenance. Redeem your credits anytime across all eligible services.
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shrink-0">
              <div>
                <span className="text-xs font-semibold text-blue-100 uppercase tracking-wider block">
                  Remaining
                </span>
                <span className="text-3xl font-black text-white">
                  {activeSubscription.remainingCredits} Credits
                </span>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <Link href="/services">
                <Button size="sm" className="bg-white hover:bg-slate-100 text-blue-900 font-black text-xs rounded-xl shadow-xs">
                  Redeem Now
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-lg font-bold text-slate-900">
              You don&apos;t have an active subscription
            </h3>
            <p className="text-xs text-slate-500">
              Subscribe to a plan to unlock discounted service credits and priority slot booking.
            </p>
          </div>
          <Link href="/plans">
            <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs">
              Explore Plans
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}

      {/* Recent Bookings Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Your Recent Bookings</h2>
          <Link href="/customer/my-bookings">
            <Button variant="ghost" className="text-blue-600 hover:text-blue-700 text-xs font-bold p-0">
              View All <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">No recent bookings found</p>
            <p className="text-xs text-slate-400">Book your first maintenance service slot today.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentBookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl border border-slate-200/80 bg-white space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {b.bookingCode}
                  </span>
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
                    className="text-[10px]"
                  >
                    {b.status}
                  </Badge>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900">{b.service.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(b.slot.date).toLocaleDateString()} • {b.slot.startTime}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Paid via:</span>
                  <span className="font-bold text-slate-700">
                    {b.bookingType === "SUBSCRIPTION" ? "Plan Credit" : formatPrice(b.price)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recommended Services */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Recommended Services</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recommendedServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onBookClick={(srv) => {
                setSelectedService(srv);
                setIsBookingOpen(true);
              }}
            />
          ))}
        </div>
      </div>

      <BookingModal
        service={selectedService}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        activeSubscription={activeSubscription}
      />
    </div>
  );
}
