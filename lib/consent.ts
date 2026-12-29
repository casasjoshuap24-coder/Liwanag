// Change the version whenever the notice changes, so everyone is asked again
export const CONSENT_VERSION = "2026-12";
const KEY = "liwanag-consent";

export type AgeGroup = "13-17" | "18+";
export type Consent = { version: string; ageGroup: AgeGroup; acceptedAt: string };

export function readConsent(): Consent | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Consent | null;
    return saved?.version === CONSENT_VERSION ? saved : null;
  } catch {
    return null;
  }
}

export function saveConsent(ageGroup: AgeGroup): Consent {
  const consent = { version: CONSENT_VERSION, ageGroup, acceptedAt: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(consent));
  } catch {
    // Storage blocked: the person will be asked again next visit
  }
  return consent;
}