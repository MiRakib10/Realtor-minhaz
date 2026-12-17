"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) {
          router.replace("/admin");
        }
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid username or password.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-shell">
      <div className="admin-login-topbar">
        <ThemeToggle />
      </div>
      <div className="admin-login-card">
        <div className="admin-login-header">
          <Link href="/" className="brand admin-login-brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M5 17.5L18 6.5L31 17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 14.5V29.5H26.5V14.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M14.5 29.5V20.5H21.5V29.5" stroke="#C49A5B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="brand-text">
              <span className="brand-name">
                Realtor<strong>Minhaz</strong>
              </span>
              <span className="brand-tag">Admin Portal</span>
            </span>
          </Link>

          <p className="eyebrow">Founder Access</p>
          <h1>Sign In to Manage Listings</h1>
          <p className="admin-login-sub">
            Add new properties, upload photos, update prices, and review client inquiries.
          </p>
        </div>

        <form className="admin-login-form" onSubmit={handleSubmit}>
          {error && (
            <div className="admin-alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="adminUsername">Username or Email</label>
            <input
              id="adminUsername"
              type="text"
              placeholder="minhaz"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="adminPassword">Password</label>
            <div className="password-input-wrap">
              <input
                id="adminPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? "Signing In..." : "Sign In to Dashboard"}
          </button>
        </form>

        <div className="admin-login-footer">
          <p className="admin-credential-hint">
            Default local credentials: <code>minhaz</code> / <code>minhaz123</code> (customize in <code>.env.local</code>)
          </p>
          <Link href="/" className="admin-back-link">
            &larr; Back to RealtorMinhaz Home
          </Link>
        </div>
      </div>
    </main>
  );
}
