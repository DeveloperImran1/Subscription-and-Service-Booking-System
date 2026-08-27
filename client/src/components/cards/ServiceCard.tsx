import React from "react";
import Image from "next/image";
import { IService } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Calendar, ArrowRight } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface ServiceCardProps {
  service: IService;
  onBookClick?: (service: IService) => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  onBookClick,
}) => {
  const fallbackImage =
    "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop";

  return (
    <Card className="overflow-hidden border-slate-200/80 hover:shadow-lg transition-all duration-300 group flex flex-col h-full bg-white">
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <Image
          src={service.image || fallbackImage}
          alt={service.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3">
          {service.category && (
            <Badge variant="secondary" className="bg-white/90 backdrop-blur-sm shadow-xs font-medium text-slate-800">
              {service.category.name}
            </Badge>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <Badge variant={service.status === "ACTIVE" ? "success" : "destructive"} className="shadow-xs">
            {service.status}
          </Badge>
        </div>
      </div>

      <CardContent className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-2">
          <h4 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
            {service.name}
          </h4>
          <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">
            {service.description}
          </p>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-medium">
              <Clock className="h-4 w-4 text-blue-500" />
              <span>{service.durationMin} mins duration</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Starting from</span>
              <span className="text-lg font-bold text-slate-900">
                {formatPrice(service.price)}
              </span>
            </div>
          </div>

          <Button
            onClick={() => onBookClick && onBookClick(service)}
            disabled={service.status !== "ACTIVE"}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
          >
            <Calendar className="mr-2 h-4 w-4" />
            Book Service Slot
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
