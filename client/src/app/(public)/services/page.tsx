"use client";

import React, { useEffect, useState } from "react";
import { ICategory, IService, ISubscription } from "@/types";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { BookingModal } from "@/components/dialogs/BookingModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Wrench } from "lucide-react";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function ServicesPage() {
  const [services, setServices] = useState<IService[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedService, setSelectedService] = useState<IService | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState<boolean>(false);
  const [activeSubscription, setActiveSubscription] = useState<ISubscription | null>(null);

  useEffect(() => {
    fetchCategories();
    fetchActiveSubscription();
  }, []);

  useEffect(() => {
    fetchServices();
  }, [selectedCategory, searchTerm]);

  const fetchCategories = async () => {
    try {
      const res = await clientFetch("/categories");
      const data = await res.json();
      if (data.success) setCategories(data.data || []);
    } catch {}
  };

  const fetchActiveSubscription = async () => {
    try {
      const res = await clientFetch("/subscriptions/my-active-subscription");
      const data = await res.json();
      if (data.success) setActiveSubscription(data.data);
    } catch {}
  };

  const fetchServices = async () => {
    try {
      const params = new URLSearchParams();
      params.set("status", "ACTIVE");
      if (selectedCategory) params.set("categoryId", selectedCategory);
      if (searchTerm) params.set("searchTerm", searchTerm);

      const res = await clientFetch(`/services?${params.toString()}`);
      const data = await res.json();
      if (data.success) setServices(data.data || []);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-800">
            <Wrench className="h-3.5 w-3.5" />
            <span>Full Catalog</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Explore All Available Services
          </h1>
          <p className="text-sm text-slate-500 max-w-xl">
            Filter by category or search to find the exact maintenance service you need with immediate slot availability.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search service name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-11 border-slate-200"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <Button
              variant={selectedCategory === "" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("")}
              className="rounded-xl font-bold text-xs shrink-0"
            >
              All Categories
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat.id)}
                className="rounded-xl font-bold text-xs shrink-0"
              >
                {cat.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Services Grid */}
        {services.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200 p-8 space-y-2">
            <p className="text-base font-bold text-slate-700">No matching services found</p>
            <p className="text-xs text-slate-400">Try adjusting your category filter or search keywords.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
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
        )}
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
