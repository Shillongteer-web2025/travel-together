import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Car, Clock, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { Trip } from "../backend.d";
import { TripStatus } from "../backend.d";
import { formatDate, paymentLabel, vehicleLabel } from "../lib/utils";

interface TripCardProps {
  trip: Trip;
  index?: number;
}

function formatStartTime(startTime: bigint): string {
  const totalMinutes = Number(startTime);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const h = hours.toString().padStart(2, "0");
  const m = minutes.toString().padStart(2, "0");
  return `${h}:${m}`;
}

type StatusConfig = {
  label: string;
  className: string;
};

function getStatusConfig(status: TripStatus): StatusConfig {
  switch (status) {
    case TripStatus.Started:
      return {
        label: "Trip Started",
        className:
          "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-400",
      };
    case TripStatus.NotStarted:
      return {
        label: "Not Started",
        className:
          "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-400",
      };
    case TripStatus.Ended:
      return {
        label: "Trip Ended",
        className: "bg-muted text-muted-foreground border-border",
      };
    case TripStatus.Cancelled:
      return {
        label: "Cancelled",
        className: "bg-destructive/10 text-destructive border-destructive/30",
      };
  }
}

export function TripCard({ trip, index = 1 }: TripCardProps) {
  const statusConfig = getStatusConfig(trip.status);

  return (
    <Link to={`/trips/${trip.id}`} data-ocid={`trips.item.${index}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer border-border">
        <CardContent className="p-4">
          {/* Header: route + status badge */}
          <div className="flex items-start justify-between mb-3 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span className="font-semibold text-sm truncate">
                {trip.origin} → {trip.destination}
              </span>
            </div>
            <Badge
              variant="outline"
              className={`text-xs shrink-0 font-medium ${statusConfig.className}`}
              data-ocid={`trips.status.${index}`}
            >
              {statusConfig.label}
            </Badge>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3 shrink-0" />
              <span>{formatDate(trip.startDate)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{formatStartTime(trip.startTime)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 shrink-0" />
              <span>{trip.seats.toString()} seats</span>
            </div>
            <div className="flex items-center gap-1">
              <Car className="w-3 h-3 shrink-0" />
              <span>{vehicleLabel(trip.vehicle)}</span>
            </div>
          </div>

          {/* Footer: payment + amount */}
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
            <Badge variant="outline" className="text-xs">
              {paymentLabel(String(trip.payment))}
            </Badge>
            {trip.amount != null && trip.amount > 0n && (
              <span className="text-sm font-semibold text-primary">
                ₹{trip.amount.toString()}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
