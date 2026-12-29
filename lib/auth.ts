import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, updateProfile, sendEmailVerification,
  sendPasswordResetEmail, onIdTokenChanged, signOut, type User,
} from "firebase/auth";
import { db } from "./firebase";
import type { Reporter } from "./types";

export type Account = Reporter & { verified: boolean };

// Uses the same Firebase app as your Firestore, so firebase.ts stays unchanged
const auth = () => getAuth(db.app);

const toAccount = (u: User): Account => ({
  uid: u.uid,
  email: u.email ?? "",
  fullName: u.displayName || (u.email ?? "").split("@")[0],
  photoUrl: u.photoURL ?? "",
  verified: u.emailVerified,
});

export const watchAccount = (onChange: (account: Account | null) => void) =>
  onIdTokenChanged(auth(), (u) => onChange(u ? toAccount(u) : null));

export async function signInGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await signInWithPopup(auth(), provider);
}

export async function signInEmail(email: string, password: string) {
  await signInWithEmailAndPassword(auth(), email, password);
}

export async function signUpEmail(fullName: string, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(auth(), email, password);
  await updateProfile(user, { displayName: fullName });
  await sendEmailVerification(user);
  await user.getIdToken(true); // refreshes the screen with the new name
}

export async function resendVerification() {
  const user = auth().currentUser;
  if (user) await sendEmailVerification(user);
}

export async function checkVerification() {
  const user = auth().currentUser;
  if (!user) return false;
  await user.reload();
  await user.getIdToken(true);
  return user.emailVerified;
}

export const resetPassword = (email: string) => sendPasswordResetEmail(auth(), email);

export const logOut = () => signOut(auth());

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "Wrong email or password.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/email-already-in-use": "That email already has an account. Sign in instead, or use Google.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/popup-closed-by-user": "Google sign-in was cancelled.",
  "auth/unauthorized-domain": "This website is not yet allowed in Firebase sign-in settings.",
  "auth/operation-not-allowed": "This sign-in method is not turned on in Firebase.",
  "auth/too-many-requests": "Too many tries. Please wait a few minutes.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
};

export const authMessage = (err: unknown) =>
  MESSAGES[(err as { code?: string })?.code ?? ""] ?? "Something went wrong. Please try again.";