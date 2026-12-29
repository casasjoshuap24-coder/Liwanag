"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { getAuth } from "firebase/auth";
import {
  Camera, Check, ExternalLink, Image as ImageIcon, LightbulbOff, LoaderCircle, LocateFixed,
  MapPin, RefreshCw, Star, SunDim, TriangleAlert, Unplug, X, Zap,
} from "lucide-react";
import SignIn, { inputStyle } from "./SignIn";
import { watchAccount, type Account } from "../lib/auth";
import { submitReport } from "../lib/surveys";
import { inBiliran } from "../lib/biliran";

const RATINGS = ["Tap a star", "Very poor", "Poor", "Okay", "Good", "Excellent"];
const PROBLEMS = [
  { label: "Light is off", Icon: LightbulbOff },
  { label: "Too dim", Icon: SunDim },
  { label: "Flickering", Icon: Zap },
  { label: "Damaged pole", Icon: TriangleAlert },
  { label: "Exposed wires", Icon: Unplug },
];

const field = `mt-1 resize-none ${inputStyle}`;
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400";

function Step({ number, title, done, children }: { number: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <section className={`rounded-2xl border p-4 transition ${done ? "border-green-500/50 bg-green-500/10" : "border-[#1d3a6e] bg-[#0c2350]/60"}`}>
      <h3 className="mb-3 flex items-center gap-2 font-bold">
        <span className={`grid size-7 place-items-center rounded-full text-sm ${done ? "bg-green-500 text-white" : "bg-yellow-400 text-slate-900"}`}>
          {done ? <Check className="size-4" strokeWidth={3} /> : number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/* Google profile photo, or the first letter of the name if there is none */
function Avatar({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-blue-600 text-lg font-bold text-white">
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img src={src} alt={`Profile photo of ${name}`} referrerPolicy="no-referrer" onError={() => setFailed(true)}
      className="size-12 shrink-0 rounded-full border-2 border-yellow-400 object-cover" />
  );
}

export default function ReportModal({ onClose }: { onClose: () => void }) {
  const [account, setAccount] = useState<Account | null | undefined>(undefined); // undefined = still checking
  const [gps, setGps] = useState<GeolocationCoordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [complaint, setComplaint] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => watchAccount(setAccount), []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const getGps = () => {
    if (!navigator.geolocation) return setMessage("GPS is not supported on this device.");
    setLocating(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        if (!inBiliran(coords.latitude, coords.longitude)) {
          setGps(null);
          return setMessage("You appear to be outside Biliran Province.");
        }
        setGps(coords);
      },
      (error) => {
        setLocating(false);
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? "Location is blocked. Allow it in your browser settings, then try again."
            : "Couldn't get your location. Move to an open area and try again."
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const choosePhoto = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = ""; // allows picking the same file again
    if (!file) return;
    if (file.size >= 10 * 1024 * 1024) return setMessage("Photo must be smaller than 10 MB.");
    setMessage("");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhoto(null);
    setPreview("");
  };

  const problems = complaint.split(", ").filter(Boolean);

  // Tap once to add a problem, tap again to remove it
  const toggleProblem = (text: string) =>
    setComplaint((c) => {
      const list = c.split(", ").filter(Boolean);
      const next = list.includes(text) ? list.filter((x) => x !== text) : [...list, text];
      return next.join(", ").slice(0, 500);
    });

  const reset = () => {
    setGps(null);
    removePhoto();
    setNotes("");
    setRating(0);
    setComplaint("");
    setMessage("");
    setDone(false);
  };

  const steps = [
    { name: "Sign in", ok: !!account?.verified },
    { name: "Location", ok: !!gps },
    { name: "Photo", ok: !!photo },
    { name: "Rating", ok: rating > 0 },
  ];
  const missing = steps.filter((s) => !s.ok);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!account?.verified || !gps || !photo || !rating) return;
    setSaving(true);
    setMessage("");
    try {
      const { verified, ...reporter } = account;
      await submitReport({ gps, photo, notes, satisfaction: rating, complaint, reporter });
      setDone(true);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="py-8 text-center" role="status">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-green-500 text-white shadow-[0_0_30px_rgba(34,197,94,.5)]">
          <Check className="size-10" strokeWidth={3} />
        </div>
        <h2 className="mt-4 text-2xl font-bold">Thank you, {account?.fullName.split(" ")[0]}!</h2>
        <p className="mt-2 text-slate-400">Your report was sent. It will appear on the map once approved.</p>
        <button type="button" onClick={onClose} className={`mt-6 w-full rounded-2xl bg-yellow-400 py-3.5 font-bold text-slate-900 hover:bg-yellow-300 ${focusRing}`}>
          Back to map
        </button>
        <button type="button" onClick={reset} className={`mt-3 w-full rounded-2xl border border-[#2a5aa8] py-3 text-sm font-bold hover:bg-white/5 ${focusRing}`}>
          Report another streetlight
        </button>
      </div>
    );
  }

  const fileButton = "flex flex-1 cursor-pointer flex-col items-center gap-2 rounded-xl py-5 text-sm font-bold focus-within:ring-2 focus-within:ring-yellow-400";
  const shown = hover || rating;

  // SignIn stays outside the report form
  return (
    <div className="space-y-4">
      <header className="pr-10">
        <div className="flex items-center gap-3">
          {account && <Avatar key={account.fullName} src={getAuth().currentUser?.photoURL ?? null} name={account.fullName} />}
          <div>
            <h2 className="text-xl font-extrabold">Report a <span className="text-yellow-400">streetlight</span></h2>
            <p className="text-sm text-slate-400">Four quick steps to get it checked.</p>
          </div>
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-1.5">
          {steps.map((s) => (
            <li key={s.name} className={`text-center text-xs font-semibold ${s.ok ? "text-green-300" : "text-slate-400"}`}>
              <span className={`mb-1 block h-1.5 rounded-full transition-colors ${s.ok ? "bg-green-500" : "bg-white/10"}`} />
              {s.name}
              <span className="sr-only">{s.ok ? " done" : " not done"}</span>
            </li>
          ))}
        </ol>
      </header>

      <SignIn account={account} />

      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={saving} className="min-w-0 space-y-4">
          <Step number={2} title="Location" done={!!gps}>
            <p className="mb-3 flex gap-2 rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-3 text-xs text-yellow-200">
              <MapPin className="size-4 shrink-0" />
              <span><strong>Stand directly in front of the streetlight</strong> before getting your location, so the map shows its exact spot.</span>
            </p>

            <button type="button" onClick={getGps} disabled={locating}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold ${focusRing} ${gps ? "border border-green-500/50 text-green-300" : "bg-blue-600 text-white hover:bg-blue-500"}`}>
              {locating ? <LoaderCircle className="size-4 animate-spin" /> : gps ? <RefreshCw className="size-4" /> : <LocateFixed className="size-4" />}
              {locating ? "Finding you..." : gps ? "Update location" : "Use my current location"}
            </button>

            {gps && (
              <div className="mt-3 text-center text-xs" aria-live="polite">
                <p className={`font-bold ${gps.accuracy <= 30 ? "text-green-300" : "text-amber-300"}`}>
                  {gps.accuracy <= 30 ? "Good signal" : "Weak signal. Move to an open area and update."}
                  {" "}(within {Math.round(gps.accuracy)} m)
                </p>
                <a href={`https://www.google.com/maps?q=${gps.latitude},${gps.longitude}`} target="_blank" rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-blue-300 underline">
                  Check this spot on Google Maps <ExternalLink className="size-3" />
                </a>
              </div>
            )}
          </Step>

          <Step number={3} title="Photo" done={!!photo}>
            {preview ? (
              <div className="relative">
                <img src={preview} alt="Selected streetlight" className="h-52 w-full rounded-xl object-cover" />
                <button type="button" onClick={removePhoto}
                  className={`absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white ${focusRing}`}>
                  <X className="size-3.5" /> Remove
                </button>
              </div>
            ) : (
              <>
                <p className="mb-2 text-xs text-slate-400">Show the whole pole and lamp if you can.</p>
                <div className="flex gap-2">
                  <label className={`${fileButton} bg-blue-600 text-white hover:bg-blue-500`}>
                    <Camera className="size-6" /> Take photo
                    <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => choosePhoto(e.target)} />
                  </label>
                  <label className={`${fileButton} border border-dashed border-[#2a5aa8] hover:bg-white/5`}>
                    <ImageIcon className="size-6" /> From gallery
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => choosePhoto(e.target)} />
                  </label>
                </div>
              </>
            )}
          </Step>

          <Step number={4} title="Rate the lighting" done={rating > 0}>
            <div className="flex justify-center gap-2" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setRating(n)} onMouseEnter={() => setHover(n)}
                  aria-label={`${n} of 5: ${RATINGS[n]}`} aria-pressed={rating === n}
                  className={`rounded-lg p-1 transition hover:scale-110 ${focusRing} ${n <= shown ? "text-yellow-400" : "text-slate-600"}`}>
                  <Star className="size-9" fill={n <= shown ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <p className="mt-1 text-center text-sm font-medium text-slate-300">{RATINGS[shown]}</p>
          </Step>

          <section className="space-y-3 rounded-2xl border border-[#1d3a6e] bg-[#0c2350]/60 p-4">
            <h3 className="font-bold">Details <span className="text-sm font-normal text-slate-400">(optional)</span></h3>

            <div className="flex flex-wrap gap-2">
              {PROBLEMS.map(({ label, Icon }) => {
                const active = problems.includes(label);
                return (
                  <button type="button" key={label} onClick={() => toggleProblem(label)} aria-pressed={active}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold ${focusRing} ${active ? "border-yellow-400 bg-yellow-400 text-slate-900" : "border-[#2a5aa8] text-slate-200 hover:bg-white/5"}`}>
                    <Icon className="size-3.5" /> {label}
                  </button>
                );
              })}
            </div>

            <label className="block text-sm font-semibold">
              Comments
              <textarea rows={2} maxLength={500} className={field} value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="Any problem or suggestion?" />
              <span className="block text-right text-xs font-normal text-slate-500">{complaint.length}/500</span>
            </label>

            <label className="block text-sm font-semibold">
              Landmark or notes
              <textarea rows={2} maxLength={500} className={field} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Near the barangay hall" />
            </label>
          </section>
        </fieldset>

        <div className="sticky -bottom-6 -mx-6 -mb-6 border-t border-[#1d3a6e] bg-[#06142f]/95 px-6 py-4 backdrop-blur">
          {message && <p role="alert" className="mb-2 rounded-lg bg-red-500/15 p-2 text-sm text-red-300">{message}</p>}
          {missing.length > 0 && (
            <p className="mb-2 text-center text-xs text-slate-400">Still needed: {missing.map((s) => s.name).join(", ")}</p>
          )}
          <button disabled={saving || missing.length > 0}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-3.5 font-bold text-slate-900 shadow-lg hover:bg-yellow-300 disabled:bg-[#1b2c50] disabled:text-slate-400 disabled:shadow-none ${focusRing}`}>
            {saving && <LoaderCircle className="size-4 animate-spin" />}
            {saving ? "Sending..." : "Submit report"}
          </button>
        </div>
      </form>
    </div>
  );
}