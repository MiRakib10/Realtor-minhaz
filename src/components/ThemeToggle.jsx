"use client";

import { useState, useEffect } from "react";

const THEME_KEY = "realtorminhaz_theme";

export default function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current =
      document.documentElement.dataset.theme ||
      localStorage.getItem(THEME_KEY) ||
      "light";
    const normalized = current === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = normalized;
    setTheme(normalized);
    setMounted(true);

    const onStorage = (e) => {
      if (e.key === THEME_KEY) {
        const next = e.newValue === "dark" ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        setTheme(next);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      className={`theme-toggle-btn ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
      title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.25" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 2.75V5M12 19V21.25M4.75 12H2.5M21.5 12H19.25M18.36 5.64L16.77 7.23M7.23 16.77L5.64 18.36M18.36 18.36L16.77 16.77M7.23 7.23L5.64 5.64"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20.35 14.95A8.5 8.5 0 0 1 9.05 3.65 8.5 8.5 0 1 0 20.35 14.95Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span className="theme-toggle-label">{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}
