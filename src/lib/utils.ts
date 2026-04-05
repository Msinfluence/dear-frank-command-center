import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
}

export function formatRelative(iso: string | null): string {
  if (!iso) return "—";
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const hours = Math.round(abs / 3_600_000);
  const days = Math.round(hours / 24);
  const prefix = diff < 0 ? "" : "in ";
  const suffix = diff < 0 ? " ago" : "";
  if (hours < 24) return `${prefix}${hours}h${suffix}`;
  return `${prefix}${days}d${suffix}`;
}

export function formatCurrency(cents: number, currency: string = "gbp"): string {
  const pounds = cents / 100;
  if (currency === "gbp") {
    return `£${pounds.toFixed(2)}`;
  }
  return `${pounds.toFixed(2)} ${currency.toUpperCase()}`;
}
