"use client";

import React, { useEffect, useState } from "react";
import { IService, ISlot, IUser } from "@/types";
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
import { Plus, Trash2, Calendar, Clock, UserCheck } from "lucide-react";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function AdminSlotsPage() {
  const [slots, setSlots] = useState<ISlot[]>([]);
  const [services, setServices] = useState<IService[]>([]);
  const [staffList, setStaffList] = useState<IUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);

  const [formData, setFormData] = useState({
    serviceId: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "10:00 AM",
    endTime: "11:30 AM",
    capacity: 2,
    staffId: "",
  });

  useEffect(() => {
    fetchSlots();
    fetchServices();
    fetchStaff();
  }, []);

  const fetchSlots = async () => {
    setIsLoading(true);
    try {
      const res = await clientFetch("/slots");
      const data = await res.json();
      if (data.success) setSlots(data.data || []);
    } catch {
      toast.error("Failed to load slots");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await clientFetch("/services?status=ACTIVE");
      const data = await res.json();
      if (data.success) {
        setServices(data.data || []);
        if (data.data && data.data.length > 0) {
          setFormData((prev) => ({ ...prev, serviceId: data.data[0].id }));
        }
      }
    } catch {}
  };

  const fetchStaff = async () => {
    try {
      const res = await clientFetch("/users?role=STAFF");
      const data = await res.json();
      if (data.success) setStaffList(data.data || []);
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.serviceId) return toast.error("Please select a service");

    try {
      const res = await clientFetch("/slots", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
          capacity: Number(formData.capacity),
          staffId: formData.staffId || undefined,
        }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success("Time slot generated successfully!");
        setIsDialogOpen(false);
        fetchSlots();
      } else {
        toast.error(data.message || "Failed to create slot");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const handleDelete = async (slot: ISlot) => {
    if (!confirm("Are you sure you want to deactivate this slot?")) return;

    try {
      const res = await clientFetch(`/slots/${slot.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Slot deactivated");
        fetchSlots();
      } else {
        toast.error(data.message || "Cannot delete slot with active bookings");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const columns = [
    {
      header: "Service",
      accessor: (row: ISlot) => (
        <span className="font-bold text-slate-900 text-sm">{row.service?.name}</span>
      ),
    },
    {
      header: "Date",
      accessor: (row: ISlot) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>
            {new Date(row.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      ),
    },
    {
      header: "Time Window",
      accessor: (row: ISlot) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-900 font-bold">
          <Clock className="h-3.5 w-3.5 text-blue-600" />
          <span>
            {row.startTime} - {row.endTime}
          </span>
        </div>
      ),
    },
    {
      header: "Capacity & Booked",
      accessor: (row: ISlot) => {
        const isFull = row.bookedCount >= row.capacity;
        return (
          <div className="flex items-center gap-2">
            <Badge variant={isFull ? "destructive" : "secondary"} className="text-xs">
              {row.bookedCount} / {row.capacity} Booked
            </Badge>
          </div>
        );
      },
    },
    {
      header: "Assigned Staff",
      accessor: (row: ISlot) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-700">
          <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>
            {row.staff
              ? row.staff.name || row.staff.profile?.fullName || row.staff.email
              : "Unassigned"}
          </span>
        </div>
      ),
    },
    {
      header: "Actions",
      accessor: (row: ISlot) => (
        <div className="flex items-center justify-end gap-2">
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
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Time Slots Scheduling</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create real-time bookable windows and assign field technicians
          </p>
        </div>
        <Button
          onClick={() => setIsDialogOpen(true)}
          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Create Slot
        </Button>
      </div>

      <ManagementTable
        columns={columns}
        data={slots}
        isLoading={isLoading}
        searchKey="startTime"
        emptyMessage="No time slots configured. Click 'Create Slot' to schedule one."
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Create New Time Slot
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Service *
              </label>
              <select
                value={formData.serviceId}
                onChange={(e) => setFormData({ ...formData, serviceId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                required
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMin}m)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Date *
                </label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Max Capacity *
                </label>
                <Input
                  type="number"
                  min="1"
                  max="20"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                  className="h-10"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Start Time *
                </label>
                <Input
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  placeholder="10:00 AM"
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  End Time *
                </label>
                <Input
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  placeholder="11:30 AM"
                  className="h-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Assigned Staff Member
              </label>
              <select
                value={formData.staffId}
                onChange={(e) => setFormData({ ...formData, staffId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              >
                <option value="">None (Unassigned)</option>
                {staffList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name || st.profile?.fullName || st.email} ({st.email})
                  </option>
                ))}
              </select>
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
                Save Time Slot
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
