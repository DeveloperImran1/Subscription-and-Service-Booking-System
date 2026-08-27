"use client";

import React, { useEffect, useState } from "react";
import { IService, ISubscriptionPlan } from "@/types";
import { ManagementTable } from "@/components/table/ManagementTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, Zap } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<ISubscriptionPlan[]>([]);
  const [services, setServices] = useState<IService[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [editingPlan, setEditingPlan] = useState<ISubscriptionPlan | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: 99,
    durationDays: 30,
    serviceCredits: 4,
    isActive: true,
    serviceIds: [] as string[],
  });

  useEffect(() => {
    fetchPlans();
    fetchServices();
  }, []);

  const fetchPlans = async () => {
    setIsLoading(true);
    try {
      const res = await clientFetch("/plans");
      const data = await res.json();
      if (data.success) setPlans(data.data || []);
    } catch {
      toast.error("Failed to load subscription plans");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await clientFetch("/services?status=ACTIVE");
      const data = await res.json();
      if (data.success) setServices(data.data || []);
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Plan name is required");
    if (formData.serviceIds.length === 0) return toast.error("Select at least one covered service");

    try {
      const url = editingPlan ? `/plans/${editingPlan.id}` : "/plans";
      const method = editingPlan ? "PATCH" : "POST";

      const res = await clientFetch(url, {
        method,
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          durationDays: Number(formData.durationDays),
          serviceCredits: Number(formData.serviceCredits),
        }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(editingPlan ? "Plan updated!" : "Plan created!");
        setIsDialogOpen(false);
        setEditingPlan(null);
        fetchPlans();
      } else {
        toast.error(data.message || "Failed to save plan");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const handleDelete = async (plan: ISubscriptionPlan) => {
    if (!confirm(`Are you sure you want to deactivate "${plan.name}"?`)) return;

    try {
      const res = await clientFetch(`/plans/${plan.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Plan marked as inactive");
        fetchPlans();
      } else {
        toast.error(data.message || "Cannot delete plan");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const toggleServiceId = (id: string) => {
    if (formData.serviceIds.includes(id)) {
      setFormData({
        ...formData,
        serviceIds: formData.serviceIds.filter((sid) => sid !== id),
      });
    } else {
      setFormData({
        ...formData,
        serviceIds: [...formData.serviceIds, id],
      });
    }
  };

  const columns = [
    {
      header: "Plan Name",
      accessor: (row: ISubscriptionPlan) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-blue-600" />
            <span className="font-bold text-slate-900">{row.name}</span>
          </div>
          <span className="text-xs text-slate-400 line-clamp-1">{row.description}</span>
        </div>
      ),
    },
    {
      header: "Price",
      accessor: (row: ISubscriptionPlan) => (
        <span className="font-black text-slate-900 text-xs">{formatPrice(row.price)}</span>
      ),
    },
    {
      header: "Credits Included",
      accessor: (row: ISubscriptionPlan) => (
        <Badge variant="secondary" className="font-bold text-xs">
          {row.serviceCredits} Credits
        </Badge>
      ),
    },
    {
      header: "Validity",
      accessor: (row: ISubscriptionPlan) => `${row.durationDays} Days`,
      className: "text-xs text-slate-600",
    },
    {
      header: "Status",
      accessor: (row: ISubscriptionPlan) => (
        <Badge variant={row.isActive ? "success" : "secondary"} className="text-[10px]">
          {row.isActive ? "ACTIVE" : "INACTIVE"}
        </Badge>
      ),
    },
    {
      header: "Actions",
      accessor: (row: ISubscriptionPlan) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditingPlan(row);
              setFormData({
                name: row.name,
                description: row.description || "",
                price: Number(row.price),
                durationDays: row.durationDays,
                serviceCredits: row.serviceCredits,
                isActive: row.isActive,
                serviceIds: row.planServices?.map((ps) => ps.serviceId) || [],
              });
              setIsDialogOpen(true);
            }}
            className="h-8 w-8 p-0"
          >
            <Edit2 className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleDelete(row)}
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
      className: "text-right",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Subscription Plans
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage packages, service credit bundles, and covered services
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingPlan(null);
            setFormData({
              name: "",
              description: "",
              price: 99,
              durationDays: 30,
              serviceCredits: 4,
              isActive: true,
              serviceIds: services.map((s) => s.id),
            });
            setIsDialogOpen(true);
          }}
          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Add Plan
        </Button>
      </div>

      <ManagementTable
        columns={columns}
        data={plans}
        isLoading={isLoading}
        searchKey="name"
        emptyMessage="No subscription plans found."
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg p-6 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              {editingPlan ? "Edit Subscription Plan" : "Add New Subscription Plan"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Plan Name *
              </label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Premium Home Care"
                className="h-10"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Price ($) *
                </label>
                <Input
                  type="number"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Credits *
                </label>
                <Input
                  type="number"
                  min="1"
                  value={formData.serviceCredits}
                  onChange={(e) =>
                    setFormData({ ...formData, serviceCredits: Number(e.target.value) })
                  }
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Validity (Days) *
                </label>
                <Input
                  type="number"
                  min="1"
                  value={formData.durationDays}
                  onChange={(e) =>
                    setFormData({ ...formData, durationDays: Number(e.target.value) })
                  }
                  className="h-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Description
              </label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Key benefits and perks included"
                className="h-10"
              />
            </div>

            {/* Included Services Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Covered Services *
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-xl bg-slate-50/50">
                {services.map((srv) => {
                  const checked = formData.serviceIds.includes(srv.id);
                  return (
                    <label
                      key={srv.id}
                      className={`flex items-center gap-2 p-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        checked ? "bg-blue-100/80 text-blue-900" : "bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleServiceId(srv.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="truncate">{srv.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button type="submit" className="rounded-xl bg-blue-600 hover:bg-blue-700 font-bold">
                {editingPlan ? "Update Plan" : "Save Plan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
