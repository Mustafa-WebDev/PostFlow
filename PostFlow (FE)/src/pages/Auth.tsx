import React, { useState } from "react";
import { GitBranch, Lock, Mail, User as UserIcon, Eye, EyeOff, Loader2, ArrowRight, Sparkles } from "lucide-react";
import type { User, AuthResponse } from "../types/auth";
import { loginUser, registerUser } from "../lib/api";
import { setToken, setStoredUser } from "../lib/authStorage";
import { ThemeToggle } from "../components/ThemeToggle";
import "./Auth.css";

interface AuthProps {
  onAuthSuccess: (user: User, token: string) => void;
}

export function Auth({ onAuthSuccess }: AuthProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    if (mode === "signup" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setLoading(true);
      let res: AuthResponse;

      if (mode === "login") {
        res = await loginUser({ email, password });
      } else {
        res = await registerUser({ name, email, password });
      }

      setToken(res.token);
      setStoredUser(res.user);
      onAuthSuccess(res.user, res.token);
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-header-top">
        <ThemeToggle />
      </div>
      <div className="auth-card">

        <div className="auth-brand">
          <div className="auth-brand-mark">
            <GitBranch size={24} color="#0b0d13" />
          </div>
          <h1>Post Flow</h1>
          <span>Enterprise AI Post Assembly & Workflow Engine</span>
        </div>

        {/* Tab Selector */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setError(null);
            }}
          >
            Log In
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
          >
            Sign Up
          </button>
        </div>

        {/* Error Alert */}
        {error && <div className="auth-error-alert">{error}</div>}

        {/* Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "signup" && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <div className="input-wrap">
                <UserIcon size={16} className="input-icon" />
                <input
                  id="name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <div className="input-wrap">
              <Mail size={16} className="input-icon" />
              <input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <Lock size={16} className="input-icon" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>{mode === "login" ? "Logging in…" : "Creating account…"}</span>
              </>
            ) : (
              <>
                <span>{mode === "login" ? "Log In to Workflows" : "Create Free Account"}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <Sparkles size={14} color="var(--signal)" />
          <span>Workflows are saved against your authenticated user session.</span>
        </div>
      </div>
    </div>
  );
}
