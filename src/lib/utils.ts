import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function daysUntil(isoDate: string): number {
  return (new Date(isoDate).getTime() - Date.now()) / 86_400_000;
}

export function formatDaysLeft(isoDate: string): string {
  const d = daysUntil(isoDate);
  if (d < 0)   return 'Expired';
  if (d < 1)   return 'Today';
  if (d < 2)   return 'Tomorrow';
  return `${Math.floor(d)}d`;
}

export function perishabilityClass(isoDate: string): string {
  const d = daysUntil(isoDate);
  if (d < 3)  return 'badge-red';
  if (d < 7)  return 'badge-amber';
  return 'badge-green';
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString();
}
