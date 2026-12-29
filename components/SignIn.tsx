"use client";

import { useState } from "react";
import { Check, LoaderCircle, LogOut } from "lucide-react";
import { authMessage, logOut, signInGoogle, type Account } from "../lib/auth";

export const inputStyle =
  "w-full rounded-xl border border-[#1d3a6e] bg-[#081a3b] p-3 text-sm font-normal text-white placeholder:text-slate-500 focus:border-yellow-400 focus:outline-none";

export default function SignIn({ account }: { account: Account | null | undefined }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const done = !!account?.verified;

  return (
    <section className={`rounded-2xl border p-4 ${done ? "border-green-500/50 bg-green-500/10" : "border-[#1d3a6e] bg-[#0c2350]/60"}`}>
      <h3 className="mb-3 flex items-center gap-2 font-bold">
        <span className={`grid size-7 place-items-center rounded-full text-sm ${done ? "bg-green-500 text-white" : "bg-yellow-400 text-slate-900"}`}>
          {done ? <Check className="size-4" strokeWidth={3} /> : 1}
        </span>
        Sign in
      </h3>

      {account === undefined ? (
        <p className="flex justify-center py-2 text-slate-400">
          <LoaderCircle className="size-5 animate-spin" aria-label="Loading" />
        </p>
      ) : account ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{account.fullName}</p>
            <p className="truncate text-xs text-slate-400">{account.email}</p>
          </div>
          <button type="button" disabled={busy} onClick={() => run(logOut)}
            className="flex items-center gap-1 rounded-full border border-[#2a5aa8] px-3 py-1.5 text-xs font-semibold">
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => run(signInGoogle)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-bold text-slate-900 hover:bg-slate-100 disabled:opacity-60">
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <span className="text-base font-extrabold text-blue-600">G</span>}
          Continue with Google
        </button>
      )}

      {account && !account.verified && (
        <p className="mt-2 text-xs text-amber-300">This email isn't verified. Sign out, then continue with Google.</p>
      )}
      {message && <p role="alert" className="mt-2 text-sm text-red-300">{message}</p>}
    </section>
  );
}