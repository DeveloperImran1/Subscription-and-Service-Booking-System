"use client";

import React, { useEffect, useState } from "react";
import { ISubscriptionPlan, ISubscription } from "@/types";
import { PlanCard } from "@/components/cards/PlanCard";
import { toast } from "sonner";
import { Zap, CheckCircle2 } from "lucide-react";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function PlansPage() {
  const [plans, setPlans] = useState<ISubscriptionPlan[]>([]);
  const [activeSubscription, setActiveSubscription] = useState<ISubscription | null>(null);
  const [subscribingId, setSubscribingId] = useState<string | null>(null);

  useEffect(() => {
    fetchPlans();
    fetchActiveSubscription();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await clientFetch("/plans?active=true");
      const data = await res.json();
      if (data.success) setPlans(data.data || []);
    } catch {}
  };

  const fetchActiveSubscription = async () => {
    try {
      const res = await clientFetch("/subscriptions/my-active-subscription");
      const data = await res.json();
      if (data.success) setActiveSubscription(data.data);
    } catch {}
  };

  const handleSubscribe = async (plan: ISubscriptionPlan) => {
    setSubscribingId(plan.id);
    try {
      const res = await clientFetch("/subscriptions/purchase", {
        method: "POST",
        body: JSON.stringify({ subscriptionPlanId: plan.id }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Subscribed to ${plan.name}! ${plan.serviceCredits} credits added.`);
        setActiveSubscription(data.data);
      } else {
        toast.error(data.message || "Please log in to purchase a subscription.");
      }
    } catch {
      toast.error("Failed to connect to backend server.");
    } finally {
      setSubscribingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3.5 py-1 text-xs font-bold text-blue-800">
            <Zap className="h-3.5 w-3.5" />
            <span>Priority Servicing & Discounted Credits</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            Choose Your Subscription Plan
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            All plans include guaranteed service priority, flexible credits, and instant refund upon cancellation.
          </p>
        </div>

        {/* Active Plan Banner (if logged in user has one) */}
        {activeSubscription && (
          <div className="max-w-2xl mx-auto p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
              <div>
                <h4 className="font-bold text-sm text-emerald-950">
                  Active Subscription: {activeSubscription.plan?.name}
                </h4>
                <p className="text-xs text-emerald-700">
                  {activeSubscription.remainingCredits} Credits Remaining (Valid until{" "}
                  {new Date(activeSubscription.endDate).toLocaleDateString()})
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-8 items-stretch">
          {plans.map((plan, index) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isPopular={index === 1}
              onSubscribeClick={handleSubscribe}
              isSubscribing={subscribingId === plan.id}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
