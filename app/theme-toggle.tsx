"use client";

import { useEffect, useRef } from "react";

type Theme = "dark" | "light";

const THEME_OVERRIDE_KEY = "theme-override";
const LIGHT_START_HOUR = 7;
const DARK_START_HOUR = 19;

function getCurrentTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

// The window shows Amsterdam, so the page keeps Amsterdam's day and night too.
function amsterdamMinutes(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    timeZone: "Europe/Amsterdam",
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function getAutomaticTheme(date = new Date()): Theme {
  const hour = Math.floor(amsterdamMinutes(date) / 60);
  return hour >= LIGHT_START_HOUR && hour < DARK_START_HOUR
    ? "light"
    : "dark";
}

function getNextThemeBoundary(date = new Date()) {
  const minutes = amsterdamMinutes(date);
  const light = LIGHT_START_HOUR * 60;
  const dark = DARK_START_HOUR * 60;
  const target = minutes < light ? light : minutes < dark ? dark : light + 24 * 60;
  const boundary = new Date(date.getTime() + (target - minutes) * 60000);
  boundary.setSeconds(0, 0);
  return boundary;
}

function getThemeForNow(date = new Date()): Theme {
  const savedOverride = localStorage.getItem(THEME_OVERRIDE_KEY);

  if (!savedOverride) return getAutomaticTheme(date);

  try {
    const override = JSON.parse(savedOverride) as {
      theme?: unknown;
      expiresAt?: unknown;
    };
    const isValidTheme = override.theme === "light" || override.theme === "dark";
    const isCurrent = Number(override.expiresAt) > date.getTime();

    if (isValidTheme && isCurrent) return override.theme as Theme;
  } catch {}

  localStorage.removeItem(THEME_OVERRIDE_KEY);
  return getAutomaticTheme(date);
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;

  const themeColor = document.querySelector('meta[name="theme-color"]');
  themeColor?.setAttribute(
    "content",
    theme === "light" ? "#f5ecd9" : "#1a1a18",
  );
}

export function ThemeToggle() {
  const buttonRef = useRef<HTMLButtonElement>(null);

  function updateLabel(theme: Theme) {
    const nextTheme = theme === "light" ? "dark" : "light";
    const boundary = getNextThemeBoundary();
    const boundaryTime = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(boundary);
    const label = `Switch to ${nextTheme} theme until ${boundaryTime}`;

    buttonRef.current?.setAttribute("aria-label", label);
    buttonRef.current?.setAttribute("title", label);
  }

  useEffect(() => {
    let boundaryTimer: number | undefined;

    function syncTheme() {
      document.documentElement.dataset.evening = String(getAutomaticTheme() === "dark");
      const theme = getThemeForNow();
      applyTheme(theme);
      updateLabel(theme);
    }

    function scheduleBoundary() {
      window.clearTimeout(boundaryTimer);

      const now = new Date();
      const boundary = getNextThemeBoundary(now);
      const delay = Math.max(0, boundary.getTime() - now.getTime() + 100);

      boundaryTimer = window.setTimeout(() => {
        localStorage.removeItem(THEME_OVERRIDE_KEY);
        syncTheme();
        scheduleBoundary();
      }, delay);
    }

    function syncWhenVisible() {
      if (document.visibilityState === "visible") {
        syncTheme();
        scheduleBoundary();
      }
    }

    syncTheme();
    scheduleBoundary();
    document.addEventListener("visibilitychange", syncWhenVisible);
    window.addEventListener("focus", syncWhenVisible);

    return () => {
      window.clearTimeout(boundaryTimer);
      document.removeEventListener("visibilitychange", syncWhenVisible);
      window.removeEventListener("focus", syncWhenVisible);
    };
  }, []);

  function toggleTheme() {
    const nextTheme = getCurrentTheme() === "light" ? "dark" : "light";
    const expiresAt = getNextThemeBoundary().getTime();

    localStorage.setItem(
      THEME_OVERRIDE_KEY,
      JSON.stringify({ theme: nextTheme, expiresAt }),
    );
    applyTheme(nextTheme);
    updateLabel(nextTheme);
  }

  return (
    <button
      ref={buttonRef}
      className="theme-toggle"
      type="button"
      aria-label="Switch color theme"
      title="Switch color theme"
      onClick={toggleTheme}
    >
      <span className="theme-icon theme-icon-sun" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="3.25" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.64 5.64l1.41 1.41M16.95 16.95l1.41 1.41M18.36 5.64l-1.41 1.41M7.05 16.95l-1.41 1.41" />
        </svg>
      </span>
      <span className="theme-icon theme-icon-moon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </span>
    </button>
  );
}
