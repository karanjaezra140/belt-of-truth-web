"use client";

import { useState } from "react";
import { HiOutlineDownload } from "react-icons/hi";
import { ANDROID_APP_URL, promptInstall, useInstall } from "@/lib/install";

const buttonClass =
  "notch-sm inline-flex w-full items-center justify-center gap-2 bg-gold-500 px-6 py-3.5 font-bold text-navy-950 transition-colors hover:bg-gold-400";

/** The right way to install the app on whatever the visitor is using. */
export function InstallSteps() {
  const { isApp, canPrompt, platform } = useInstall();
  const [asked, setAsked] = useState(false);

  if (isApp) {
    return <p className="font-semibold text-navy-800">You are already using the app.</p>;
  }

  if (platform === "android" && ANDROID_APP_URL) {
    return (
      <div>
        <a href={ANDROID_APP_URL} className={buttonClass}>
          <HiOutlineDownload className="text-xl" /> Download the Android app
        </a>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          Open the downloaded file and choose Install. If Android asks, allow installing from your
          browser.
        </p>
      </div>
    );
  }

  if (canPrompt) {
    return (
      <div>
        <button
          type="button"
          className={buttonClass}
          onClick={async () => {
            setAsked(await promptInstall());
          }}
        >
          <HiOutlineDownload className="text-xl" /> Install the app
        </button>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          It takes a few seconds and uses very little space.
        </p>
      </div>
    );
  }

  if (asked) {
    return (
      <p className="font-semibold text-navy-800">
        Installing. Open Belt of Truth from your home screen when it appears.
      </p>
    );
  }

  const steps =
    platform === "ios"
      ? [
          "Open this page in Safari.",
          "Tap the Share button.",
          "Choose Add to Home Screen, then Add.",
        ]
      : platform === "android"
        ? [
            "Open this page in Chrome.",
            "Tap the three dots at the top right.",
            "Choose Add to Home screen, then Install.",
          ]
        : [
            "Open this page in Chrome or Edge.",
            "Open the browser menu and choose to install Belt of Truth.",
            "To read on your phone, open this website there and install it.",
          ];
  return (
    <ol className="space-y-4">
      {steps.map((step, i) => (
        <li key={step} className="flex items-start gap-4">
          <span className="notch-sm flex h-9 w-9 shrink-0 items-center justify-center bg-navy-800 font-bold text-white">
            {i + 1}
          </span>
          <span className="pt-1.5 text-gray-700">{step}</span>
        </li>
      ))}
    </ol>
  );
}
