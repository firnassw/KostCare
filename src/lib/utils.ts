import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberDots(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  return digits ? new Intl.NumberFormat("id-ID").format(Number(digits)) : "";
}

export function parseNumberDots(formatted: string): number {
  const digits = formatted.replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}
