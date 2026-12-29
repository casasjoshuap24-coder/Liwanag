import { collection, doc, writeBatch, serverTimestamp, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./firebase";
import type { Survey, Report } from "./types";

const COLLECTION = "streetlight_surveys";
const REPORTERS = "streetlight_reporters"; // private: name, email, photo

export function watchApproved(
  onData: (surveys: Survey[]) => void,
  onError: (error: Error) => void
) {
  const q = query(collection(db, COLLECTION), where("reviewStatus", "==", "approved"));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Survey)),
    onError
  );
}

const localIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, -1);
};

// Shrinks the photo to fit in a Firestore document (1 MB limit)
async function toBase64(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");

  for (const size of [1000, 800, 600, 400]) {
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const data = canvas.toDataURL("image/jpeg", 0.7).split(",")[1];
    if (data.length < 400_000) return data;
  }
  throw new Error("Photo is too large. Please try another one.");
}

export async function submitReport({ gps, photo, notes, satisfaction, complaint, reporter }: Report) {
  const docRef = doc(collection(db, COLLECTION));
  const photoBase64 = await toBase64(photo);
  const batch = writeBatch(db); // both are saved, or neither

  batch.set(docRef, {
    id: docRef.id,
    uid: reporter.uid,
    surveyorEmail: "",
    poleId: "",
    latitude: gps.latitude,
    longitude: gps.longitude,
    gpsAccuracy: gps.accuracy,
    capturedAt: localIso(),
    roadClass: "Local",
    poleType: "",
    lampType: "",
    workingStatus: "Working",
    poleHeight: 0,
    armLength: 0,
    poleSpacing: 0,
    conditionRating: 3,
    avgLux: 0,
    minLux: 0,
    maxLux: 0,
    ratedWatts: 0,
    measuredWatts: 0,
    voltage: 0,
    voltageDropPct: 0,
    insulationMohm: 0,
    groundingOhm: 0,
    hoursPerNight: 0,
    notes,
    satisfaction,
    complaint,
    imagePath: "",
    imageUrl: "",
    photoBase64,
    isDraft: 0,
    isNotified: 0,
    reviewStatus: "review",
    remarks: "",
    source: "web",
  });

  batch.set(doc(db, REPORTERS, docRef.id), {
    uid: reporter.uid,
    email: reporter.email,
    fullName: reporter.fullName,
    photoUrl: reporter.photoUrl,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}