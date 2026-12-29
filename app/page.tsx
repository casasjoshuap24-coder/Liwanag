"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ConsentModal from "../components/ConsentModal";
import ReportModal from "../components/ReportModal";
import type { Focus } from "../components/SurveyMap";
import { readConsent } from "../lib/consent";
import { watchApproved } from "../lib/surveys";
import { TOWNS, STATUS_COLORS, statusOf, photoOf } from "../lib/biliran";
import type { Survey } from "../lib/types";

const SurveyMap = dynamic(() => import("../components/SurveyMap"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-[#0a1f45]" />,
});

const card = "border border-[#1d3a6e] bg-gradient-to-br from-[#0c2350] to-[#06142f]";

function Icon({ d, className = "size-5", fill = false }: { d: string; className?: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill={fill ? "currentColor" : "none"}
      stroke={fill ? "none" : "currentColor"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.300 1 2.100V17h6v-.2c0-.8.400-1.600 1-2.100A7 7 0 0 0 12 2Z",
  check: "M22 12a10 10 0 1 1-5-8.660M8 11.5l4 4L22 5",
  warning: "M12 3 2 21h20L12 3Zm0 7v5m0 3h.01",
  star: "m12 2 3.100 6.300 6.900 1-5 4.900 1.200 6.800L12 17.8 5.800 21 7 14.200 2 9.300l6.900-1L12 2Z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.300-4.300",
  pin: "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.500a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5Z",
  chevron: "m9 5 7 7-7 7",
  down: "m5 9 7 7 7-7",
  report: "M5 21V11m7 10V3m7 18v-7",
};

function Logo() {
  return (
    <img src="/logo.png" alt="Liwanag logo" width={48} height={48}
      className="size-12 shrink-0 rounded-2xl object-contain" />
  );
}

/* Drawn banner. To use a real photo, save it as public/hero.jpg */
function HeroArt() {
  return (
    <>
      <svg viewBox="0 0 800 160" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-full sm:w-3/5">
        {Array.from({ length: 22 }, (_, i) => (
          <circle key={i} cx={150 + i * 31} cy={112 - (i % 4) * 7 - i} r={22 + (i % 3) * 8} fill={i % 2 ? "#0b2a2a" : "#0d3326"} />
        ))}
        <path d="M0 160 330 118H800v42Z" fill="#111c33" />
        <path d="M60 160 420 122H800" fill="none" stroke="#facc15" strokeWidth="2" opacity=".5" />
        {[
          [300, 92, 0.45], [350, 82, 0.55], [405, 70, 0.65], [470, 56, 0.75], [550, 40, 0.9], [660, 20, 1.1],
        ].map(([x, y, s]) => (
          <g key={x}>
            <path d={`M${x} 132V${y}q0 ${-8 * s} ${-12 * s} ${-8 * s}`} fill="none" stroke="#94a3b8" strokeWidth={2.5 * s} />
            <circle cx={x - 13 * s} cy={y - 7 * s} r={14 * s} fill="#fde68a" opacity=".22" />
            <circle cx={x - 13 * s} cy={y - 7 * s} r={4.5 * s} fill="#fffbeb" />
          </g>
        ))}
        <path d="M712 100h70v28h-70Z" fill="#1e293b" />
        <path d="M706 100h82l-8-9h-66Z" fill="#334155" />
        <path d="M722 106h20v22h-20Zm30 0h20v13h-20Z" fill="#fbbf24" opacity=".85" />
      </svg>
      <div className="absolute inset-y-0 right-0 w-full bg-cover bg-center sm:w-3/5" style={{ backgroundImage: "url(/hero.jpg)" }} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#071a3d] via-[#071a3d]/80 to-transparent sm:via-40% sm:to-70%" />
    </>
  );
}

export default function Home() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<Focus>(null);
  const [selected, setSelected] = useState("");
  const [town, setTown] = useState("");
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [consentFor, setConsentFor] = useState<"visit" | "report" | null>(null);
  const [consented, setConsented] = useState(false); // still works if storage is blocked
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      watchApproved(
        (data) => { setSurveys(data); setLoading(false); },
        (e) => { setError(e.message); setLoading(false); }
      ),
    []
  );

  // Ask on first visit. Checked after load because localStorage doesn't exist on the server
  useEffect(() => {
    const t = setTimeout(() => {
      if (!readConsent()) setConsentFor((current) => current ?? "visit");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      setConsentFor(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shown = surveys
    .filter(
      (s) =>
        (status === "All" || statusOf(s) === status) &&
        `${s.poleId ?? ""} ${s.notes ?? ""}`.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => (b.capturedAt ?? "").localeCompare(a.capturedAt ?? ""));

  const rated = surveys.filter((s) => s.satisfaction > 0);
  const stats: { label: string; value: ReactNode; icon: string; color: string; fill?: boolean }[] = [
    { label: "Streetlights", value: surveys.length, icon: ICONS.bulb, color: "#facc15" },
    { label: "Working", value: surveys.filter((s) => statusOf(s) === "Working").length, icon: ICONS.check, color: "#10c46a" },
    { label: "Need attention", value: surveys.filter((s) => ["Dim", "Flickering", "Not working"].includes(statusOf(s))).length, icon: ICONS.warning, color: "#fb8c00" },
    { label: "Average rating", value: rated.length ? (rated.reduce((sum, s) => sum + s.satisfaction, 0) / rated.length).toFixed(1) : "—", icon: ICONS.star, color: "#1a7cff", fill: true },
  ];

  const openReport = () => {
    if (consented || readConsent()) setOpen(true);
    else setConsentFor("report");
  };

  const selectTown = (name: string) => {
    setTown(name);
    const match = TOWNS.find((t) => t.name === name);
    setFocus(match ? { position: match.position, zoom: 14 } : null);
  };

  const showOnMap = (s: Survey) => {
    setSelected(s.id);
    setFocus({ position: [s.latitude, s.longitude], zoom: 18 });
    if (window.innerWidth < 1024) {
      mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="min-h-screen bg-[#030d23] pb-28 text-white [color-scheme:dark] sm:pb-6">
      <header className="sticky top-0 z-30 border-b border-[#14305f] bg-[#04112b]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <h1 className="font-bold leading-tight sm:text-xl">Liwanag</h1>
              <p className="text-xs text-slate-400">Province of Biliran</p>
            </div>
          </div>
          <button type="button" onClick={openReport}
            className="hidden items-center gap-2 rounded-full bg-yellow-400 px-5 py-2.5 text-sm font-bold text-slate-900 shadow-[0_0_20px_rgba(250,204,21,.35)] transition hover:bg-yellow-300 sm:flex">
            <Icon d={ICONS.report} className="size-4" /> Report Streetlight
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-4">
        <section className={`${card} relative overflow-hidden rounded-3xl`}>
          <HeroArt />
          <div className="relative flex min-h-36 items-center gap-6 p-6">
            <svg viewBox="0 0 150 80" className="hidden w-40 shrink-0 md:block" aria-hidden="true">
              <g stroke="#facc15" strokeWidth="3" strokeLinecap="round">
                <path d="M45 8v12M22 16l7 10M68 16l-7 10M8 33l11 6M82 33l-11 6" />
              </g>
              <path d="M28 52a18 18 0 0 1 34-9L40 54Z" fill="#facc15" />
              <path d="M2 74 55 42l12 8 22-18 58 36" fill="none" stroke="#facc15" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <div>
              <h2 className="text-2xl font-extrabold sm:text-4xl">
                Brighter, safer streets in <span className="text-yellow-400">Biliran</span>
              </h2>
              <p className="mt-2 max-w-xl text-sm text-blue-100 sm:text-base">
                Browse approved streetlight surveys, or report one near you in under a minute.
              </p>
            </div>
          </div>
        </section>

        {error && <p role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-red-300">{error}</p>}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className={`${card} relative flex items-center gap-3 overflow-hidden rounded-2xl p-4 sm:gap-5 sm:px-6`}>
              <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 right-0 h-3/5 w-3/5" aria-hidden="true">
                <path d="M0 60C80 58 130 45 200 0v60Z" fill={s.color} opacity=".3" />
                <path d="M0 60C80 58 130 45 200 0" fill="none" stroke={s.color} strokeWidth="2" />
              </svg>
              <span className="relative grid size-11 shrink-0 place-items-center rounded-full text-white sm:size-16"
                style={{ background: s.color, boxShadow: `0 0 24px ${s.color}80` }}>
                <Icon d={s.icon} fill={s.fill} className="size-6 sm:size-8" />
              </span>
              <div className="relative">
                <p className="text-2xl font-extrabold leading-none sm:text-4xl">{loading ? "…" : s.value}</p>
                <p className="mt-1 text-xs text-slate-200 sm:text-base">{s.label}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_260px]">
            <label className={`${card} flex items-center gap-3 rounded-full px-5 focus-within:border-yellow-400`}>
              <Icon d={ICONS.search} />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search pole ID or notes..." aria-label="Search"
                className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-slate-400" />
            </label>
            <label className={`${card} relative flex items-center rounded-full focus-within:border-yellow-400`}>
              <Icon d={ICONS.pin} fill className="pointer-events-none absolute left-5 size-5 text-red-500" />
              <select value={town} onChange={(e) => selectTown(e.target.value)} aria-label="Go to town"
                className="w-full appearance-none rounded-full bg-transparent py-3 pl-12 pr-10 text-sm font-semibold outline-none">
                <option value="" className="bg-[#0c2350]">All Biliran</option>
                {TOWNS.map((t) => <option key={t.name} value={t.name} className="bg-[#0c2350]">{t.name}</option>)}
              </select>
              <Icon d={ICONS.down} className="pointer-events-none absolute right-5 size-4" />
            </label>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {["All", ...Object.keys(STATUS_COLORS)].map((name) => (
              <button type="button" key={name} onClick={() => setStatus(name)} aria-pressed={status === name}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition ${status === name ? "border-yellow-400 bg-yellow-400 text-slate-900" : "border-[#1d3a6e] bg-[#08183a] text-slate-100 hover:border-blue-400"}`}>
                {name !== "All" && <span className="size-3 rounded-full" style={{ background: STATUS_COLORS[name] }} />}
                {name}
              </button>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[400px_1fr]">
          <div ref={mapRef} className="relative isolate z-0 h-[60vh] min-h-96 overflow-hidden rounded-2xl border border-[#2a5aa8] shadow-[0_0_24px_rgba(37,99,235,.2)] lg:order-2 lg:h-[70vh]">
            <SurveyMap surveys={shown} focus={focus} />
          </div>

          <aside className="space-y-3 lg:order-1 lg:h-[70vh] lg:overflow-y-auto lg:pr-1">
            <p className="text-sm font-semibold text-slate-200">
              {loading ? "Loading streetlights..." : `Showing ${shown.length} of ${surveys.length}`}
            </p>

            {loading && [1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-2xl bg-[#0c2350]" />)}

            {!loading && shown.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#2a5aa8] p-8 text-center text-slate-400">
                <p className="text-3xl">🔦</p>
                <p className="mt-2 font-medium">No streetlights found</p>
                <button type="button" onClick={() => { setSearch(""); setStatus("All"); }} className="mt-2 text-sm font-semibold text-yellow-400">Clear filters</button>
              </div>
            )}

            {shown.map((s) => (
              <button type="button" key={s.id} onClick={() => showOnMap(s)} aria-pressed={selected === s.id}
                className={`${card} flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:border-blue-400 ${selected === s.id ? "!border-yellow-400 shadow-[0_0_16px_rgba(250,204,21,.35)]" : ""}`}>
                {photoOf(s)
                  ? <img src={photoOf(s)} alt="Streetlight" loading="lazy" className="size-28 shrink-0 rounded-xl object-cover" />
                  : <span className="grid size-28 shrink-0 place-items-center rounded-xl bg-[#0f2a5c] text-3xl">💡</span>}
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block truncate text-lg font-bold">{s.poleId || "Streetlight"}</span>
                  <span className="inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white" style={{ background: STATUS_COLORS[statusOf(s)] }}>{statusOf(s)}</span>
                  <span className="block text-base leading-none text-yellow-400">{"★".repeat(s.satisfaction || 0)}</span>
                  <span className="flex items-center gap-1.5 text-sm text-slate-300">
                    <Icon d={ICONS.pin} fill className="size-4 shrink-0 text-slate-400" />
                    <span className="truncate">{s.notes || "No notes"}</span>
                  </span>
                </span>
                <Icon d={ICONS.chevron} className="size-5 shrink-0" />
              </button>
            ))}
          </aside>
        </section>
      </main>

      <button type="button" onClick={openReport} className="fixed inset-x-4 bottom-4 z-40 rounded-2xl bg-yellow-400 py-4 font-bold text-slate-900 shadow-xl sm:hidden">
        + Report Streetlight
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-sm sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#2a5aa8] bg-[#06142f] p-6 text-white shadow-2xl sm:rounded-3xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/10 text-xl text-slate-300 hover:bg-white/20">×</button>
            <ReportModal onClose={() => setOpen(false)} />
          </div>
        </div>
      )}

      {consentFor && (
        <ConsentModal
          onAccept={() => {
            setConsented(true);
            setOpen(consentFor === "report");
            setConsentFor(null);
          }}
          onDecline={() => setConsentFor(null)}
        />
      )}
    </div>
  );
}