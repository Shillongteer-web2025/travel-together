import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Convert a date string (YYYY-MM-DD) to nanoseconds timestamp (bigint) */
export function dateToNs(dateStr: string): bigint {
  const ms = new Date(dateStr).getTime();
  return BigInt(ms) * BigInt(1_000_000);
}

/** Convert a time string (HH:MM) to minutes from midnight as bigint */
export function timeToMinutes(timeStr: string): bigint {
  const [hours, mins] = timeStr.split(":").map(Number);
  return BigInt((hours ?? 0) * 60 + (mins ?? 0));
}

/** Format a nanosecond timestamp (bigint) to a human-readable date string */
export function formatDate(tsNs: bigint): string {
  const ms = Number(tsNs / 1_000_000n);
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Human-readable label for payment preference */
export function paymentLabel(payment: string): string {
  const map: Record<string, string> = {
    free: "Free (company only)",
    fuelSplit: "Fuel Split",
    fixedContribution: "Fixed Contribution",
  };
  return map[payment] ?? payment;
}

/** Human-readable label for vehicle type */
export function vehicleLabel(vehicle: {
  __kind__: string;
  other?: string;
}): string {
  const map: Record<string, string> = {
    car: "Car",
    suv: "SUV",
    van: "Van",
    bike: "Bike",
    other: vehicle.other ?? "Other",
  };
  return map[vehicle.__kind__] ?? vehicle.__kind__;
}
