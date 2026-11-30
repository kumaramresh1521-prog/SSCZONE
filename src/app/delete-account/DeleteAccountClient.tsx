"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, ShieldAlert, CheckCircle2, Mail, Lock, Smartphone } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function DeleteAccountClient() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [deletedSuccess, setDeletedSuccess] = useState("");

  useEffect(() => {
    let active = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        setUserEmail(data.user?.email || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleWebSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMsg("Please enter your registered email and password.");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword.trim(),
      });
      if (error) {
        setErrorMsg(error.message || "Sign in failed.");
      } else {
        setUserEmail(data.user?.email || loginEmail.trim());
        setLoginPassword("");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setErrorMsg('Please type "DELETE" in the box below to confirm permanent deletion.');
      return;
    }

    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ confirmation: "DELETE" }),
      });

      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        setErrorMsg(payload?.error || "Account deletion failed. Please try again.");
        setBusy(false);
        return;
      }

      await supabase.auth.signOut().catch(() => {});
      setDeletedSuccess(
        `Account (${payload.deletedEmail || userEmail || "SSCZone user"}) and all synced cloud records have been permanently deleted.`
      );
      setUserEmail(null);
      setConfirmText("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error while deleting account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/70">
      <section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-12 px-4">
        <div className="mx-auto max-w-3xl text-center">
          <Trash2 className="mx-auto h-10 w-10 text-rose-400 mb-3" />
          <h1 className="text-3xl font-extrabold md:text-4xl">Delete SSCZone Account &amp; Data</h1>
          <p className="mt-2 text-sm text-blue-200 max-w-xl mx-auto">
            Permanent self-service account &amp; data deletion for SSCZone Website and Android App users.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-10 space-y-6">
        <div className="rounded-3xl border border-gray-200 bg-white p-6 md:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-gray-900">What data is deleted?</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            When you delete your SSCZone account, the following cloud data associated with your account is permanently removed and cannot be recovered:
          </p>
          <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1.5">
            <li>Your login credentials, email address, and profile record</li>
            <li>Synced syllabus tracker progress and custom study notes</li>
            <li>Saved cloud bookmarks and previous year test attempt history</li>
            <li>Active session tokens across web and Android app</li>
          </ul>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 leading-relaxed">
            <strong>Device-only offline data:</strong> If you saved offline shift papers or local progress inside the SSCZone Android app without signing in, clearing app data or uninstalling the app removes all local device data immediately.
          </div>
        </div>

        <div className="rounded-3xl border border-gray-200 bg-white p-6 md:p-8 shadow-xs">
          {deletedSuccess ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-base">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>Account Deleted Successfully</span>
              </div>
              <p className="text-sm leading-relaxed">{deletedSuccess}</p>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Return to SSCZone Home
                </Link>
              </div>
            </div>
          ) : checkingSession ? (
            <p className="text-sm text-gray-500">Checking account session...</p>
          ) : !userEmail ? (
            <form onSubmit={handleWebSignIn} className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">Sign in to Delete Your Account</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Verify ownership of the SSCZone account you want to permanently remove.
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Registered Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {busy ? "Signing in..." : "Sign In & Continue"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleDeleteAccount} className="space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-900 space-y-1">
                  <p className="font-extrabold text-sm">Signed in as: {userEmail}</p>
                  <p>This action is irreversible. Your account and all cloud progress will be wiped permanently.</p>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Type <span className="font-mono text-rose-600">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full max-w-xs rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-bold text-gray-900 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy || confirmText.trim().toUpperCase() !== "DELETE"}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {busy ? "Deleting permanently..." : "Permanently Delete My Account & Data"}
              </button>
            </form>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-gray-900">
              <Smartphone className="h-4 w-4 text-blue-600" />
              <span>Delete from SSCZone Android App</span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Open the <strong>SSCZone</strong> app → tap <strong>Account</strong> tab → scroll to{" "}
              <strong>Delete Account</strong> and confirm.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-gray-900">
              <Mail className="h-4 w-4 text-blue-600" />
              <span>Need Manual Assistance?</span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Send an email from your registered email address to{" "}
              <a href="mailto:support@ssczone.com" className="font-bold text-blue-600 underline">
                support@ssczone.com
              </a>{" "}
              with subject <strong>Delete My SSCZone Account</strong>. Requests are completed within 48 hours.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
