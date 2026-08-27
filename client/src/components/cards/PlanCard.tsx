import React from "react";
import { ISubscriptionPlan } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Zap, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface PlanCardProps {
  plan: ISubscriptionPlan;
  isPopular?: boolean;
  onSubscribeClick?: (plan: ISubscriptionPlan) => void;
  isSubscribing?: boolean;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  isPopular = false,
  onSubscribeClick,
  isSubscribing = false,
}) => {
  return (
    <Card
      className={`relative overflow-hidden border-2 transition-all duration-300 flex flex-col justify-between h-full bg-white ${
        isPopular
          ? "border-blue-600 shadow-xl shadow-blue-500/10 -translate-y-1"
          : "border-slate-200/80 hover:border-slate-300 hover:shadow-md"
      }`}
    >
      {isPopular && (
        <div className="absolute top-0 right-0">
          <div className="bg-gradient-to-l from-blue-600 to-indigo-600 text-white text-xs font-bold px-4 py-1 rounded-bl-xl shadow-xs uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Most Popular
          </div>
        </div>
      )}

      <CardContent className="p-7 flex flex-col justify-between flex-1 gap-6">
        <div className="space-y-4">
          <div className="space-y-1">
            <h4 className="text-xl font-extrabold text-slate-900">{plan.name}</h4>
            <p className="text-sm text-slate-500 line-clamp-2">{plan.description}</p>
          </div>

          <div className="flex items-baseline gap-1 py-2">
            <span className="text-3xl font-black text-slate-900">
              {formatPrice(plan.price)}
            </span>
            <span className="text-sm font-medium text-slate-500">
              / {plan.durationDays} days
            </span>
          </div>

          <div className="rounded-xl bg-blue-50/75 border border-blue-100 p-3.5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold text-blue-950 block">
                {plan.serviceCredits} Service Credits Included
              </span>
              <span className="text-xs text-blue-700">
                1 Credit = 1 Free Service Booking
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Included Services:
            </p>
            <ul className="space-y-2.5">
              {plan.planServices && plan.planServices.length > 0 ? (
                plan.planServices.map((ps) => (
                  <li key={ps.id} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="line-clamp-1 font-medium">{ps.service.name}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-400">All standard services eligible</li>
              )}
            </ul>
          </div>
        </div>

        <Button
          onClick={() => onSubscribeClick && onSubscribeClick(plan)}
          disabled={!plan.isActive || isSubscribing}
          variant={isPopular ? "default" : "outline"}
          className={`w-full h-12 font-bold rounded-xl text-sm ${
            isPopular
              ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20"
              : "border-slate-300 hover:bg-slate-50 text-slate-900"
          }`}
        >
          {isSubscribing ? "Processing..." : `Subscribe to ${plan.name}`}
        </Button>
      </CardContent>
    </Card>
  );
};
