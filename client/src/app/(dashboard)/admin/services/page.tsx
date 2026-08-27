"use client";

import React, { useEffect, useState } from "react";
import { ICategory, IService } from "@/types";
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
import { Plus, Edit2, Trash2, Clock } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function AdminServicesPage() {
  const [services, setServices] = useState<IService[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [editingService, setEditingService] = useState<IService | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: 0,
    durationMin: 60,
    categoryId: "",
    imageUrl: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });

  useEffect(() => {
    fetchServices();
    fetchCategories();
  }, []);

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const res = await clientFetch("/services");
      const data = await res.json();
      if (data.success) setServices(data.data || []);
    } catch {
      toast.error("Failed to load services");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await clientFetch("/categories");
      const data = await res.json();
      if (data.success) setCategories(data.data || []);
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Service name is required");
    if (!formData.categoryId) return toast.error("Please select a category");

    try {
      const url = editingService
        ? `/services/${editingService.id}`
        : "/services";
      const method = editingService ? "PATCH" : "POST";

      const body = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        categoryId: formData.categoryId,
        price: Number(formData.price),
        durationMin: Number(formData.durationMin),
        status: formData.status,
        image: formData.imageUrl?.trim() || undefined,
      };

      const res = await clientFetch(url, {
        method,
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(editingService ? "Service updated!" : "Service created!");
        setIsDialogOpen(false);
        setEditingService(null);
        fetchServices();
      } else {
        toast.error(data.message || "Failed to save service");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const handleDelete = async (service: IService) => {
    if (!confirm(`Are you sure you want to deactivate "${service.name}"?`)) return;

    try {
      const res = await clientFetch(`/services/${service.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Service status updated to INACTIVE");
        fetchServices();
      } else {
        toast.error(data.message || "Cannot delete service");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const columns = [
    {
      header: "Service",
      accessor: (row: IService) => (
        <div className="space-y-0.5">
          <span className="font-bold text-slate-900 block">{row.name}</span>
          <span className="text-xs text-slate-400 line-clamp-1">{row.description}</span>
        </div>
      ),
    },
    {
      header: "Category",
      accessor: (row: IService) => (
        <Badge variant="outline" className="text-xs font-semibold">
          {row.category?.name || "Uncategorized"}
        </Badge>
      ),
    },
    {
      header: "Price",
      accessor: (row: IService) => (
        <span className="font-black text-slate-900 text-xs">{formatPrice(row.price)}</span>
      ),
    },
    {
      header: "Duration",
      accessor: (row: IService) => (
        <div className="flex items-center gap-1 text-xs text-slate-600 font-medium">
          <Clock className="h-3.5 w-3.5 text-blue-500" />
          <span>{row.durationMin}m</span>
        </div>
      ),
    },
    {
      header: "Status",
      accessor: (row: IService) => (
        <Badge variant={row.status === "ACTIVE" ? "success" : "secondary"} className="text-[10px]">
          {row.status}
        </Badge>
      ),
    },
    {
      header: "Actions",
      accessor: (row: IService) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditingService(row);
              setFormData({
                name: row.name,
                description: row.description || "",
                price: Number(row.price),
                durationMin: row.durationMin,
                categoryId: row.categoryId,
                imageUrl: row.imageUrl || row.image || "",
                status: row.status,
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
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Services Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure bookable service items, durations, and pricing
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingService(null);
            setFormData({
              name: "",
              description: "",
              price: 50,
              durationMin: 60,
              categoryId: categories[0]?.id || "",
              imageUrl: "",
              status: "ACTIVE",
            });
            setIsDialogOpen(true);
          }}
          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Add Service
        </Button>
      </div>

      <ManagementTable
        columns={columns}
        data={services}
        isLoading={isLoading}
        searchKey="name"
        emptyMessage="No services found. Click 'Add Service' to create one."
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg p-6 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              {editingService ? "Edit Service" : "Add New Service"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Service Name *
              </label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Master AC Servicing"
                className="h-10"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Category *
                </label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  required
                >
                  <option value="" disabled>
                    Select Category
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Price ($) *
                </label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="h-10"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Duration (Minutes) *
                </label>
                <Input
                  type="number"
                  min="15"
                  step="15"
                  value={formData.durationMin}
                  onChange={(e) => setFormData({ ...formData, durationMin: Number(e.target.value) })}
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as "ACTIVE" | "INACTIVE" })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Description
              </label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Comprehensive service description"
                className="h-10"
              />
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
                {editingService ? "Update Service" : "Save Service"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
