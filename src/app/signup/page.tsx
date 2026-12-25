"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import GoogleSignInButton from "@/components/GoogleSignInButton";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const p = sp.get("redirect") || sp.get("next");
      if (p && p.startsWith("/") && !p.startsWith("//")) {
        setRedirectUrl(p);
      }
    }
  }, []);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const origin = typeof window !== "undefined" && window.location.origin ? window.location.origin : "";
      const siteUrl = origin && !origin.includes("localhost")
        ? origin
        : (process.env.NEXT_PUBLIC_APP_URL || "https://ssczone.com");
      const cleanUrl = siteUrl.replace(/\/$/, "");
      const emailRedirectTo = redirectUrl
        ? `${cleanUrl}/auth/callback?next=${encodeURIComponent(redirectUrl)}`
        : `${cleanUrl}/auth/callback`;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo,
        },
      });

      if (signUpError) {
        let userFriendlyMsg = signUpError.message || "Failed to create account.";
        const lowerMsg = userFriendlyMsg.toLowerCase();

        if (
          lowerMsg.includes("not authorized") ||
          lowerMsg.includes("cannot be used as it is not authorized")
        ) {
          userFriendlyMsg =
            "Email Restriction: Supabase built-in email service only allows verified team emails until Custom SMTP is connected in Supabase Auth Settings. Please contact admin for instant activation.";
        } else if (
          lowerMsg.includes("rate limit") ||
          lowerMsg.includes("once every 60 seconds") ||
          lowerMsg.includes("over_email_send_rate_limit") ||
          (signUpError as any).status === 429
        ) {
          userFriendlyMsg =
            "Email Rate Limit: Too many verification requests right now. Please wait 1 minute or ask admin to verify your account.";
        } else if (lowerMsg.includes("already registered")) {
          userFriendlyMsg =
            "An account with this email already exists. Please Sign In or reset your password.";
        }

        setError(userFriendlyMsg);
        setLoading(false);
        return;
      }

      if (data?.user) {
        if (data.user.confirmed_at || data.session) {
          try {
            await supabase.from("profiles").upsert({
              id: data.user.id,
              email: email.trim(),
              full_name: name.trim(),
            });
          } catch {}
          toast.success("Account created successfully! Welcome to SSCZone 🚀");
          router.push(redirectUrl || "/exams");
          router.refresh();
          return;
        }
      }

      setSuccess(true);
      setLoading(false);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="sm:mx-auto sm:w-full sm:max-w-md bg-white/10 backdrop-blur-xl border border-white/15 p-8 rounded-3xl shadow-2xl space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="text-2xl font-black text-white">Check your email</h2>
          <p className="text-sm text-blue-200/80 leading-relaxed">
            We sent a verification link to <b className="text-white">{email}</b>. Click the link to confirm your account and start practicing.
          </p>
          <div className="pt-4">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-bold text-gray-950 hover:bg-amber-300 transition-all text-sm"
            >
              Go to Login ➔
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Decorative Circles */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center px-4">
        {/* Logo */}
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-black text-xl shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
            ⚡
          </div>
          <span className="text-2xl font-black text-white tracking-tight">
            SSC<span className="text-amber-400">Zone</span>
          </span>
        </Link>

        <h2 className="mt-6 text-2xl sm:text-3xl font-black text-white tracking-tight">
          Create free account
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-blue-200/80">
          Join India&apos;s #1 SSC preparation and MCQ practice portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 relative z-10">
        <div className="bg-white/10 backdrop-blur-xl border border-white/15 py-8 px-6 sm:px-10 shadow-2xl rounded-3xl">
          {/* Primary Default: Continue with Google */}
          <div className="space-y-4">
            <GoogleSignInButton
              nextPath={redirectUrl || "/exams"}
              label="Continue with Google"
              onError={(msg) => setError(msg)}
            />

            {!showEmailForm && error && (
              <div className="rounded-xl bg-rose-500/20 border border-rose-500/40 p-3 text-xs font-bold text-rose-200 animate-shake">
                {error}
              </div>
            )}

            <div className="relative flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-white/15" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-blue-200/60">
                OR
              </span>
              <div className="h-px flex-1 bg-white/15" />
            </div>

            {!showEmailForm ? (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setShowEmailForm(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm transition-all cursor-pointer"
              >
                <Mail className="h-4 w-4 text-blue-200" />
                <span>Continue with Email</span>
              </button>
            ) : null}
          </div>

          {showEmailForm && (
          <form onSubmit={handleSignup} className="mt-5 space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="name" className="block text-xs font-bold text-blue-100 uppercase tracking-wider mb-2">
                Full Name
              </label>
              <div className="relative rounded-2xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-300">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  required
                  autoComplete="name"
                  className="block w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-blue-200/50 text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-blue-100 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative rounded-2xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-300">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="block w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-blue-200/50 text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-blue-100 uppercase tracking-wider mb-2">
                Create Password
              </label>
              <div className="relative rounded-2xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-300">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  minLength={6}
                  required
                  autoComplete="new-password"
                  className="block w-full pl-10 pr-11 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-blue-200/50 text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-blue-300 hover:text-white transition-colors cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-xl bg-rose-500/20 border border-rose-500/40 p-3 text-xs font-bold text-rose-200 animate-shake">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-gray-950 font-black text-sm shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-gray-950 border-t-transparent rounded-full animate-spin" />
                  <span>Creating account...</span>
                </div>
              ) : (
                <>
                  <span>Sign Up Free</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
          )}

          {/* Footer Login Link */}
          <div className="mt-6 pt-5 border-t border-white/10 text-center">
            <p className="text-xs text-blue-200/80">
              Already have an account?{" "}
              <Link
                href={redirectUrl ? `/login?redirect=${encodeURIComponent(redirectUrl)}` : "/login"}
                className="font-extrabold text-amber-400 hover:text-amber-300 underline transition-colors"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </div>

        {/* Bottom Trust Badges */}
        <div className="mt-6 flex items-center justify-center gap-4 text-xs font-semibold text-blue-200/60">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Secure 256-Bit SSL</span>
          </span>
          <span>•</span>
          <span>100% Free Signup</span>
        </div>
      </div>
    </div>
  );
}
