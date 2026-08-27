"use client";

import React, { useEffect, useState } from "react";
import { ISubscription, ISubscriptionPlan } from "@/types";
import { PlanCard } from "@/components/cards/PlanCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Zap, CheckCircle2, Clock } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function CustomerSubscriptionsPage() {
  const [activeSubscription, setActiveSubscription] = useState<ISubscription | null>(null);
  const [plans, setPlans] = useState<ISubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [subscribingId, setSubscribingId] = useState<string | null>(null);

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  const fetchSubscriptionData = async () => {
    setIsLoading(true);
    try {
      const [subRes, plansRes] = await Promise.all([
        clientFetch("/subscriptions/my-active-subscription"),
        clientFetch("/plans?active=true"),
      ]);

      const [subData, plansData] = await Promise.all([
        subRes.json(),
        plansRes.json(),
      ]);

      if (subData.success) setActiveSubscription(subData.data);
      if (plansData.success) setPlans(plansData.data || []);
    } catch {
      toast.error("Failed to load subscription status");
    } finally {
      setIsLoading(false);
    }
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
        toast.success(`Upgraded to ${plan.name}! ${plan.serviceCredits} credits added.`);
        fetchSubscriptionData();
      } else {
        toast.error(data.message || "Failed to purchase subscription");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSubscribingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Subscription Management
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View your recurring membership status, remaining credits, or switch packages
        </p>
      </div>

      {/* Active Membership Banner */}
      {activeSubscription ? (
        <div className="p-6 rounded-3xl border border-emerald-200 bg-emerald-50/50 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white font-bold">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">
                    {activeSubscription.plan?.name}
                  </h3>
                  <Badge variant="success" className="text-[10px]">
                    ACTIVE
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  Subscribed on {new Date(activeSubscription.startDate).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-left sm:text-right">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Credits Remaining
                </span>
                <span className="text-2xl font-black text-emerald-700">
                  {activeSubscription.remainingCredits} Credits
                </span>
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Renewal / Expiry
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {new Date(activeSubscription.endDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-3xl border border-dashed border-slate-300 bg-white text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">No active subscription plan</p>
          <p className="text-xs text-slate-400">
            Choose from any of our flexible recurring plans below to save on everyday bookings.
          </p>
        </div>
      )}

      {/* Available Plans Selection */}
      <div className="space-y-4 pt-4">
        <h2 className="text-lg font-bold text-slate-900">Explore Available Subscription Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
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
