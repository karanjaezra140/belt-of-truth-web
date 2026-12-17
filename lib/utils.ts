import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatKes = (amount: number) => `KSh ${amount.toLocaleString("en-KE")}`;

export const inputClasses =
  "w-full notch-sm border border-gray-300 bg-white px-4 py-3 text-base transition-colors placeholder:text-gray-500 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-gold-500/50";

/** fetch() for our own API: returns the JSON, or throws the server's message. */
export async function api<T = Record<string, unknown>>(
  url: string,
  init?: { method?: string; json?: unknown; form?: FormData }
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init?.method ?? (init?.json || init?.form ? "POST" : "GET"),
      headers: init?.json ? { "Content-Type": "application/json" } : undefined,
      body: init?.form ?? (init?.json ? JSON.stringify(init.json) : undefined),
    });
  } catch {
    throw new Error("No internet connection. Please check and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";
