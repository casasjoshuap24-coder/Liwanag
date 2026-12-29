"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapContainer, TileLayer, Marker, CircleMarker, Popup, Tooltip,
  ZoomControl, ScaleControl, useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Survey } from "../lib/types";
import { TOWNS, STATUS_COLORS, statusOf, photoOf } from "../lib/biliran";

export type Focus = { position: [number, number]; zoom: number } | null;

const CENTER: [number, number] = [11.58, 124.45]; // middle of Biliran
const ZOOM = 11; // higher = closer
const MAX_ZOOM = 17; // closest the user can zoom in

const LAYERS = {
  Street: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxNativeZoom: 19,
  },
  Satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Imagery &copy; Esri",
    maxNativeZoom: 17,
  },
};
type LayerName = keyof typeof LAYERS;

/* Dark theme for Leaflet's built-in parts */
const MAP_CSS = `
.survey-map .leaflet-container { background:#e5e7eb; font-family:inherit; }
.survey-map .gray-tiles { filter:grayscale(1) brightness(1.06) contrast(.9); }
.survey-map .leaflet-bar { border:1px solid #1d3a6e; border-radius:14px; overflow:hidden; }
.survey-map .leaflet-bar a { width:40px; height:40px; line-height:40px; background:#06142f; color:#fff; border-color:#1d3a6e; }
.survey-map .leaflet-bar a:hover { background:#0f2a5c; }
.survey-map .leaflet-bar a.leaflet-disabled { color:#64748b; }
.survey-map .leaflet-control-scale-line { background:rgba(6,20,47,.85); color:#fff; border-color:#fff; text-shadow:none; }
.survey-map .leaflet-control-attribution { background:rgba(6,20,47,.7); color:#cbd5e1; }
.survey-map .leaflet-control-attribution a { color:#93c5fd; }
.survey-map .leaflet-popup-content { color:#0f172a; }
.sl-pin { position:relative; width:48px; height:60px; }
.sl-pin svg { position:relative; display:block; filter:drop-shadow(0 4px 5px rgba(0,0,0,.45)); transform-origin:50% 100%; transition:transform .15s; }
.sl-pin:hover svg { transform:scale(1.15); }
.sl-pulse { position:absolute; left:4px; top:3px; width:40px; height:40px; border-radius:50%; background:var(--c); animation:sl-pulse 1.6s ease-out infinite; }
@keyframes sl-pulse { from { transform:scale(1); opacity:.6; } to { transform:scale(1.9); opacity:0; } }
.town-label span { position:absolute; transform:translate(-50%,-50%); white-space:nowrap; border-radius:999px;
  background:rgba(6,20,47,.85); color:#fff; font-size:12px; font-weight:700; padding:2px 10px; }
`;

const pin = (status: string) => {
  const color = STATUS_COLORS[status] ?? "#64748b";
  const alert = status === "Not working" || status === "Flickering";
  return L.divIcon({
    className: "",
    html: `<div class="sl-pin" style="--c:${color}">
      ${alert ? '<span class="sl-pulse"></span>' : ""}
      <svg viewBox="0 0 48 60" width="48" height="60" aria-hidden="true">
        <path d="M24 58C19 49 4 38 4 23a20 20 0 1 1 40 0c0 15-15 26-20 35Z" fill="${color}" stroke="#fff" stroke-width="2.5"/>
        <circle cx="24" cy="23" r="15" fill="#06142f"/>
        <path d="M28 18l-6 16h13Z" fill="#fde047" opacity=".55"/>
        <path d="M17 34V18a4 4 0 0 1 4-4h5M13 34h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M24 17.5a5 4.5 0 0 1 10 0Z" fill="#fff"/>
        <circle cx="29" cy="19" r="2.2" fill="#fde047"/>
      </svg>
    </div>`,
    iconSize: [48, 60],
    iconAnchor: [24, 58],
    popupAnchor: [0, -54],
    tooltipAnchor: [0, -52],
  });
};

const townLabel = (name: string) =>
  L.divIcon({ className: "town-label", html: `<span>${name}</span>`, iconSize: [0, 0] });

function FlyTo({ focus }: { focus: Focus }) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.flyTo(focus.position, Math.min(focus.zoom, MAX_ZOOM), { duration: 1.2 });
    else map.flyTo(CENTER, ZOOM, { duration: 1.2 });
  }, [focus, map]);
  return null;
}

const darkPanel = "rounded-full border border-[#1d3a6e] bg-[#06142f]/95 shadow-lg backdrop-blur";

function Controls({ layer, onLayer }: { layer: LayerName; onLayer: (l: LayerName) => void }) {
  const map = useMap();
  const ref = useRef<HTMLDivElement>(null);
  const [me, setMe] = useState<L.LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");

  // Stop clicks on the buttons from reaching the map
  useEffect(() => {
    if (!ref.current) return;
    L.DomEvent.disableClickPropagation(ref.current);
    L.DomEvent.disableScrollPropagation(ref.current);
  }, []);

  useEffect(() => {
    const found = (e: L.LocationEvent) => {
      setLocating(false);
      setMessage("");
      setMe(e.latlng);
      map.flyTo(e.latlng, 16);
    };
    const failed = () => {
      setLocating(false);
      setMessage("Location unavailable");
    };
    map.on("locationfound", found);
    map.on("locationerror", failed);
    return () => {
      map.off("locationfound", found);
      map.off("locationerror", failed);
    };
  }, [map]);

  const button = "px-4 py-2.5 text-sm font-bold text-slate-900 hover:bg-slate-100";

  return (
    <>
      <div ref={ref} className="absolute inset-x-3 top-3 z-[1000] flex flex-wrap items-start justify-between gap-2">
        <div className="flex overflow-hidden rounded-full bg-white shadow-lg">
          <button type="button" className={button} onClick={() => map.flyTo(CENTER, ZOOM)}>📍 Biliran</button>
          <button type="button" className={`${button} border-l border-slate-200`}
            onClick={() => { setLocating(true); map.locate({ enableHighAccuracy: true }); }}>
            {locating ? "Locating..." : "◎ Near me"}
          </button>
        </div>

        <div className={`${darkPanel} flex p-1`}>
          {(Object.keys(LAYERS) as LayerName[]).map((name) => (
            <button type="button" key={name} onClick={() => onLayer(name)} aria-pressed={layer === name}
              className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${layer === name ? "bg-yellow-400 text-slate-900" : "text-white"}`}>
              {name}
            </button>
          ))}
        </div>

        {message && <p role="alert" className="w-full rounded-2xl bg-white px-3 py-2 text-sm text-red-600 shadow-lg">{message}</p>}
      </div>

      {me && (
        <CircleMarker center={me} radius={8} pathOptions={{ color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }}>
          <Tooltip>You are here</Tooltip>
        </CircleMarker>
      )}
    </>
  );
}

function Legend({ surveys }: { surveys: Survey[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="absolute bottom-10 left-3 z-[1000] rounded-2xl border border-[#1d3a6e] bg-[#06142f]/95 text-xs text-white shadow-lg">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2 font-semibold">
        💡 {surveys.length} on map <span className="text-slate-400">{open ? "▼" : "▲"}</span>
      </button>
      {open && (
        <ul className="space-y-1.5 border-t border-[#1d3a6e] px-3 py-2">
          {Object.entries(STATUS_COLORS).map(([name, color]) => (
            <li key={name} className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: color }} />
              <span className="flex-1">{name}</span>
              <span className="ml-3 font-bold">{surveys.filter((s) => statusOf(s) === name).length}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SurveyPopup({ survey: s }: { survey: Survey }) {
  const status = statusOf(s);
  const photo = photoOf(s);

  return (
    <Popup minWidth={260} maxWidth={260} className="modern-popup">
      <div className="relative">
        {photo
          ? <img src={photo} alt="Streetlight" className="h-36 w-full object-cover" />
          : <div className="grid h-28 place-items-center bg-gradient-to-br from-[#0c2350] to-[#06142f] text-4xl">💡</div>}
        <span className="absolute bottom-2 left-2 rounded-full px-3 py-1 text-xs font-bold text-white shadow" style={{ background: STATUS_COLORS[status] }}>
          {status}
        </span>
      </div>
      <div className="space-y-2 p-4">
        <div className="text-base font-bold text-slate-900">{s.poleId || "Streetlight"}</div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="text-base text-amber-500">{"★".repeat(s.satisfaction || 0)}</span>
          {s.capturedAt && <span>{new Date(s.capturedAt).toLocaleDateString("en-PH", { dateStyle: "medium" })}</span>}
        </div>
        {s.notes && <div className="line-clamp-3 text-slate-600">{s.notes}</div>}
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`}
          target="_blank" rel="noreferrer"
          className="block rounded-xl bg-yellow-400 py-2.5 text-center font-bold !text-slate-900 hover:bg-yellow-300">
          Get directions →
        </a>
      </div>
    </Popup>
  );
}

export default function SurveyMap({ surveys, focus }: { surveys: Survey[]; focus: Focus }) {
  const [layer, setLayer] = useState<LayerName>("Street");

  return (
    <div className="survey-map relative h-full w-full">
      <style>{MAP_CSS}</style>
      <MapContainer
        center={CENTER}
        zoom={ZOOM}
        minZoom={11}
        maxZoom={MAX_ZOOM}
        maxBounds={[[11.2, 124.0], [12.05, 124.85]]}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          key={layer}
          {...LAYERS[layer]}
          maxZoom={MAX_ZOOM}
          className={layer === "Street" ? "gray-tiles" : ""}
        />
        <ZoomControl position="bottomright" />
        <ScaleControl position="bottomleft" imperial={false} />
        <FlyTo focus={focus} />
        <Controls layer={layer} onLayer={setLayer} />

        {TOWNS.map((t) => (
          <Marker key={t.name} position={t.position} icon={townLabel(t.name)} interactive={false} keyboard={false} zIndexOffset={-1000} />
        ))}

        {surveys.map((s) => (
          <Marker key={s.id} position={[s.latitude, s.longitude]} icon={pin(statusOf(s))}>
            <Tooltip direction="top">{s.poleId || "Streetlight"}</Tooltip>
            <SurveyPopup survey={s} />
          </Marker>
        ))}
      </MapContainer>

      <Legend surveys={surveys} />
    </div>
  );
}