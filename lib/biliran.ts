import type { Survey } from "./types";

export const BOUNDS: [[number, number], [number, number]] = [
  [11.4, 124.2],
  [11.85, 124.65],
];

export const TOWNS: { name: string; position: [number, number] }[] = [
  { name: "Naval", position: [11.5615, 124.397] },
  { name: "Almeria", position: [11.621, 124.38] },
  { name: "Kawayan", position: [11.68, 124.357] },
  { name: "Culaba", position: [11.655, 124.541] },
  { name: "Caibiran", position: [11.571, 124.582] },
  { name: "Cabucgayan", position: [11.473, 124.575] },
  { name: "Biliran", position: [11.466, 124.474] },
  { name: "Maripipi", position: [11.778, 124.349] },
];

export const inBiliran = (lat: number, lng: number) =>
  lat >= BOUNDS[0][0] && lat <= BOUNDS[1][0] &&
  lng >= BOUNDS[0][1] && lng <= BOUNDS[1][1];

export const STATUS_COLORS: Record<string, string> = {
  Working: "#16a34a",
  Dim: "#d97706",
  Flickering: "#ea580c",
  "Not working": "#dc2626",
  "Not assessed": "#64748b",
};

export const statusOf = (s: Survey) =>
  s.source === "web" ? "Not assessed" : s.workingStatus;

export const photoOf = (s: Survey) =>
  s.imageUrl || (s.photoBase64 ? `data:image/jpeg;base64,${s.photoBase64}` : "");