"use client";

import { useSyncExternalStore } from "react";

// Is this the installed app, and can we offer to install it?

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallState = {
  isApp: boolean;
  canPrompt: boolean;
  platform: "android" | "ios" | "desktop";
};

export const ANDROID_APP_URL = process.env.NEXT_PUBLIC_ANDROID_APP_URL || "";

const SERVER_STATE: InstallState = { isApp: false, canPrompt: false, platform: "desktop" };
let promptEvent: InstallEvent | null = null;
let state: InstallState | null = null;
const listeners = new Set<() => void>();

function detect(): InstallState {
  const agent = navigator.userAgent;
  return {
    isApp:
      matchMedia("(display-mode: standalone)").matches ||
      agent.includes("BeltOfTruthApp") ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    canPrompt: promptEvent !== null,
    platform: /android/i.test(agent)
      ? "android"
      : /iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && navigator.maxTouchPoints > 1)
        ? "ios"
        : "desktop",
  };
}

function refresh() {
  state = detect();
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  // Fires once, early, so it is captured as soon as this file loads.
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event as InstallEvent;
    refresh();
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    refresh();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const standalone = matchMedia("(display-mode: standalone)");
  standalone.addEventListener("change", refresh);
  return () => {
    listeners.delete(listener);
    standalone.removeEventListener("change", refresh);
  };
}

export const useInstall = () =>
  useSyncExternalStore(
    subscribe,
    () => (state ??= detect()),
    () => SERVER_STATE
  );

export async function promptInstall(): Promise<boolean> {
  if (!promptEvent) return false;
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  promptEvent = null;
  refresh();
  return outcome === "accepted";
}
