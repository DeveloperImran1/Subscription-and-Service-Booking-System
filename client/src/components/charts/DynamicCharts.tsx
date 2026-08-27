"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

interface BarChartData {
  month: string;
  count: number;
  revenue: number;
}

interface PieChartData {
  name: string;
  value: number;
  color: string;
}

export const DynamicBookingsBarChart: React.FC<{ data: BarChartData[] }> = ({ data = [] }) => {
  return (
    <Card className="col-span-4 border-slate-200/80">
      <CardHeader>
        <CardTitle className="text-base font-bold text-slate-900">Booking Volume & Growth</CardTitle>
        <CardDescription>Monthly service bookings performance</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          {data.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              No booking data recorded yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "none",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                  cursor={{ fill: "#f8fafc" }}
                />
                <Bar dataKey="count" name="Bookings" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const DynamicStatusPieChart: React.FC<{ data: PieChartData[] }> = ({ data = [] }) => {
  const filteredData = data.filter((d) => d.value > 0);

  return (
    <Card className="col-span-3 border-slate-200/80">
      <CardHeader>
        <CardTitle className="text-base font-bold text-slate-900">Booking Status Ratio</CardTitle>
        <CardDescription>Distribution across lifecycle states</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          {filteredData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              No bookings to display
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={filteredData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {filteredData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "none",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => <span className="text-xs text-slate-600 font-medium">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
