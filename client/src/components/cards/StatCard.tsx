import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  iconName: keyof typeof Icons;
  description?: string;
  trend?: string;
  iconBgColor?: string;
  iconColor?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  iconName,
  description,
  trend,
  iconBgColor = "bg-blue-50",
  iconColor = "text-blue-600",
}) => {
  const IconComponent = (Icons[iconName] as LucideIcon) || Icons.Activity;

  return (
    <Card className="hover:shadow-md transition-all duration-200 border-slate-200/80">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {title}
            </p>
            <p className="text-2xl font-bold tracking-tight text-slate-900">
              {value}
            </p>
          </div>
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-xl",
              iconBgColor,
            )}
          >
            <IconComponent className={cn("h-6 w-6", iconColor)} />
          </div>
        </div>

        {(description || trend) && (
          <div className="mt-4 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-3">
            <span>{description}</span>
            {trend && (
              <span className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                {trend}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
