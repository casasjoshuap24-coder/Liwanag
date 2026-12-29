"use client";

import { useState, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { saveConsent, type Consent } from "../lib/consent";

// Put your real office or project email here. It stays hidden while empty.
const CONTACT_EMAIL = "";

const AGES = [
  { value: "under13", label: "Under 13" },
  { value: "13-17", label: "13 to 17" },
  { value: "18+", label: "18 or older" },
] as const;

type Age = (typeof AGES)[number]["value"];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-bold text-white">{title}</h3>
      <p>{children}</p>
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-yellow-400" />
      <span>{children}</span>
    </label>
  );
}

export default function ConsentModal({ onAccept, onDecline }: { onAccept: (c: Consent) => void; onDecline: () => void }) {
  const [age, setAge] = useState<Age | "">("");
  const [agreed, setAgreed] = useState(false);
  const [guardian, setGuardian] = useState(false);

  const ready = agreed && (age === "18+" || (age === "13-17" && guardian));

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/80 backdrop-blur-sm sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="consent-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl border border-[#2a5aa8] bg-[#06142f] text-white shadow-2xl sm:rounded-3xl">
        <header className="flex items-center gap-3 border-b border-[#1d3a6e] p-5">
          <ShieldCheck className="size-8 shrink-0 text-yellow-400" />
          <div>
            <h2 id="consent-title" className="text-lg font-extrabold">Data privacy and terms</h2>
            <p className="text-xs text-slate-400">Please read before reporting a streetlight.</p>
          </div>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          <div tabIndex={0} className="max-h-52 space-y-3 overflow-y-auto rounded-2xl border border-[#1d3a6e] bg-[#0c2350]/60 p-4 text-sm text-slate-300">
            <Section title="What we collect">Your Google name, email and profile photo, the GPS location, the streetlight photo, your rating, comments and notes, your age group, and when you agreed.</Section>
            <Section title="Why">To check, map and repair streetlights in Biliran.</Section>
            <Section title="What becomes public">Approved reports show on the map with their location, photo, rating, comments and notes. Your name and email are kept for administrators only.</Section>
            <Section title="Your rights">Under the Data Privacy Act of 2012 (RA 10173), you may ask to see, correct or delete your data, or withdraw your consent.</Section>
            <Section title="Terms">Send only true reports and your own photos. Avoid faces and plate numbers. Do not put personal details in comments. False or abusive reports may be rejected. For emergencies such as fallen or live wires, stay away and call your electric cooperative or local emergency services.</Section>
            {CONTACT_EMAIL && <Section title="Contact">{CONTACT_EMAIL}</Section>}
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">How old are you?</legend>
            <div className="grid grid-cols-3 gap-2">
              {AGES.map((a) => (
                <label key={a.value} className={`cursor-pointer rounded-xl border py-2.5 text-center text-sm font-semibold focus-within:ring-2 focus-within:ring-yellow-400 ${age === a.value ? "border-yellow-400 bg-yellow-400 text-slate-900" : "border-[#2a5aa8]"}`}>
                  <input type="radio" name="age" value={a.value} checked={age === a.value} onChange={() => setAge(a.value)} className="sr-only" />
                  {a.label}
                </label>
              ))}
            </div>
          </fieldset>

          {age === "under13" ? (
            <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm text-red-300">
              You need to be 13 or older to send a report. You can still view the map, or ask an adult to report it.
            </p>
          ) : (
            <>
              {age === "13-17" && (
                <Check checked={guardian} onChange={setGuardian}>My parent or guardian has read this and allows me to send reports.</Check>
              )}
              <Check checked={agreed} onChange={setAgreed}>I agree to the data privacy notice and terms.</Check>
            </>
          )}
        </div>

        <footer className="flex gap-2 border-t border-[#1d3a6e] p-5">
          <button type="button" onClick={onDecline} className="flex-1 rounded-2xl border border-[#2a5aa8] py-3 text-sm font-bold hover:bg-white/5">
            View map only
          </button>
          <button type="button" disabled={!ready} onClick={() => ready && onAccept(saveConsent(age as "13-17" | "18+"))}
            className="flex-1 rounded-2xl bg-yellow-400 py-3 text-sm font-bold text-slate-900 hover:bg-yellow-300 disabled:bg-[#1b2c50] disabled:text-slate-400">
            Agree and continue
          </button>
        </footer>
      </div>
    </div>
  );
}