"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ICategory, IService, ISubscriptionPlan, ISubscription } from "@/types";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { PlanCard } from "@/components/cards/PlanCard";
import { BookingModal } from "@/components/dialogs/BookingModal";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ArrowRight,
  Zap,
  Layers,
  Wrench,
  Droplets,
} from "lucide-react";
import { toast } from "sonner";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [services, setServices] = useState<IService[]>([]);
  const [plans, setPlans] = useState<ISubscriptionPlan[]>([]);
  const [activeSubscription, setActiveSubscription] = useState<ISubscription | null>(null);
  const [selectedService, setSelectedService] = useState<IService | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isSubscribingId, setIsSubscribingId] = useState<string | null>(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [catRes, srvRes, planRes] = await Promise.all([
        clientFetch("/categories"),
        clientFetch("/services?status=ACTIVE&limit=6"),
        clientFetch("/plans?active=true"),
      ]);

      const [catData, srvData, planData] = await Promise.all([
        catRes.json(),
        srvRes.json(),
        planRes.json(),
      ]);

      if (catData.success) setCategories(catData.data || []);
      if (srvData.success) setServices(srvData.data || []);
      if (planData.success) setPlans(planData.data || []);

      // Check for active subscription
      const subRes = await clientFetch("/subscriptions/my-active-subscription");
      const subData = await subRes.json();
      if (subData.success && subData.data) {
        setActiveSubscription(subData.data);
      }
    } catch {
      // Ignore unauthenticated / initial loading errors
    }
  };

  const handleBookClick = (service: IService) => {
    setSelectedService(service);
    setIsBookingOpen(true);
  };

  const handleSubscribePlan = async (plan: ISubscriptionPlan) => {
    setIsSubscribingId(plan.id);
    try {
      const res = await clientFetch("/subscriptions/purchase", {
        method: "POST",
        body: JSON.stringify({ subscriptionPlanId: plan.id }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Successfully subscribed to ${plan.name}! ${plan.serviceCredits} service credits added.`);
        setActiveSubscription(data.data);
      } else {
        toast.error(data.message || "Please login as a Customer to subscribe.");
      }
    } catch {
      toast.error("Network error. Please make sure you are logged in.");
    } finally {
      setIsSubscribingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-200/80 bg-gradient-to-b from-white via-blue-50/20 to-[#f8fafc]">
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] opacity-40 -z-10" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center space-y-6 max-w-3xl mx-auto">
            {/* Top Chip */}
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-4 py-1.5 text-xs font-bold text-blue-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              <span>Next-Gen Subscription & Service Scheduling</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-950 leading-[1.1]">
              Reliable Home & Tech Services on <span className="text-blue-600">Subscription</span>
            </h1>

            {/* Sub-Headline */}
            <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
              Subscribe to affordable recurring service packages or book instant time slots with atomic concurrency protection and guaranteed quality.
            </p>

            {/* CTA Group */}
            <div className="flex flex-col sm:flex-row items-center gap-3.5 pt-2 w-full sm:w-auto">
              <Link href="/services" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold h-13 px-8 shadow-lg shadow-blue-500/25">
                  Explore Services
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/plans" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto rounded-xl font-bold h-13 px-8 border-slate-300 bg-white hover:bg-slate-50">
                  View Subscription Plans
                </Button>
              </Link>
            </div>

            {/* Social Proof / Metrics Banner */}
            <div className="pt-10 grid grid-cols-3 gap-6 sm:gap-12 border-t border-slate-200/80 mt-8 w-full max-w-2xl">
              <div>
                <span className="text-2xl sm:text-3xl font-black text-slate-900">100%</span>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">ACID Concurrency</p>
              </div>
              <div>
                <span className="text-2xl sm:text-3xl font-black text-slate-900">0 Overbook</span>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">Row-Level Locks</p>
              </div>
              <div>
                <span className="text-2xl sm:text-3xl font-black text-slate-900">Instant</span>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">Credit Restores</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories Section */}
      <section className="py-16 border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Service Catalog
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Popular Categories
              </h2>
            </div>
            <Link href="/services">
              <Button variant="ghost" className="text-blue-600 hover:text-blue-700 font-bold p-0">
                Browse all categories <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-md hover:border-blue-200 transition-all duration-300 group"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white font-bold group-hover:scale-105 transition-transform shadow-xs">
                    {cat.slug.includes("plumb") ? (
                      <Droplets className="h-6 w-6" />
                    ) : cat.slug.includes("elect") ? (
                      <Wrench className="h-6 w-6" />
                    ) : (
                      <Layers className="h-6 w-6" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 group-hover:text-blue-600 transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {cat.description || "Top rated home services"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Featured Services Section */}
      <section className="py-16 border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                On-Demand Services
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Book Available Service Slots
              </h2>
            </div>
            <Link href="/services">
              <Button variant="ghost" className="text-blue-600 hover:text-blue-700 font-bold p-0">
                View all services <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onBookClick={handleBookClick}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Subscription Plans Showcase */}
      <section className="py-20 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3.5 py-1 text-xs font-bold text-blue-800">
              <Zap className="h-3.5 w-3.5" />
              <span>Save up to 40% with Plans</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
              Flexible Subscription Plans
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Get monthly service credits for priority home servicing. Cancel anytime with instant unused credit restoration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-8 items-stretch">
            {plans.map((plan, index) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isPopular={index === 1}
                onSubscribeClick={handleSubscribePlan}
                isSubscribing={isSubscribingId === plan.id}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Booking Modal */}
      <BookingModal
        service={selectedService}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        activeSubscription={activeSubscription}
      />
    </div>
  );
}
