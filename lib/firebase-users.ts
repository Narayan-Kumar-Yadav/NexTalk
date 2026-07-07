"use client";

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentSnapshot,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import { RESERVED_USERNAMES, usernameSchema } from "@/lib/validators";
import type { RegisterInput } from "@/lib/validators";
import type { UserProfile } from "@/types/user-profile";

const googleProvider = new GoogleAuthProvider();

function displayNameFromEmail(email: string | null) {
  return email?.split("@")[0] || "New user";
}

export function userDocRef(uid: string) {
  return doc(db, "users", uid);
}

export function usernameDocRef(username: string) {
  return doc(db, "usernames", username);
}

export function profileFromSnapshot(snapshot: DocumentSnapshot): UserProfile | null {
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as Partial<UserProfile>;
  return {
    uid: data.uid ?? snapshot.id,
    email: data.email ?? null,
    username: data.username ?? null,
    displayName: data.displayName ?? displayNameFromEmail(data.email ?? null),
    photoURL: data.photoURL ?? null,
    bio: data.bio ?? "",
    status: data.status ?? "Hey there! I'm on NexTalk.",
    createdAt: data.createdAt ?? null,
    lastSeen: data.lastSeen ?? null,
    isOnline: data.isOnline ?? false,
    privacy: { requests: data.privacy?.requests ?? "everyone" },
    blockedUids: data.blockedUids ?? [],
  };
}

export async function ensureUserProfile(user: User, displayName?: string) {
  const ref = userDocRef(user.uid);
  const snapshot = await getDoc(ref);
  const name =
    displayName?.trim() ||
    user.displayName?.trim() ||
    displayNameFromEmail(user.email);

  if (!snapshot.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      email: user.email,
      username: null,
      displayName: name,
      photoURL: user.photoURL,
      bio: "",
      status: "Hey there! I'm on NexTalk.",
      privacy: { requests: "everyone" },
      blockedUids: [],
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
      isOnline: true,
    });
    return;
  }

  await setDoc(
    ref,
    {
      uid: user.uid,
      email: user.email,
      displayName: name,
      photoURL: user.photoURL ?? null,
      lastSeen: serverTimestamp(),
      isOnline: true,
    },
    { merge: true }
  );
}

export async function signUpWithEmail(data: RegisterInput) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    data.email.toLowerCase(),
    data.password
  );
  await updateProfile(credential.user, { displayName: data.displayName.trim() });
  await ensureUserProfile(credential.user, data.displayName);
  return credential.user;
}

export async function loginWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(
    auth,
    email.toLowerCase(),
    password
  );
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function loginWithGoogle() {
  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export function firebaseAuthMessage(error: unknown) {
  const code =
    typeof error === "object" && error && "code" in error
      ? String((error as { code?: string }).code)
      : "";

  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Incorrect email or password.";
    case "auth/popup-closed-by-user":
      return "Google sign-in was closed before it finished.";
    case "auth/weak-password":
      return "Use a stronger password.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function validateUsername(input: string) {
  const username = input.toLowerCase();
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) {
    return parsed.error.issues[0]?.message ?? "Invalid username";
  }
  if (RESERVED_USERNAMES.has(username)) {
    return "This username is reserved";
  }
  return null;
}

export async function isUsernameAvailable(username: string, uid: string) {
  const invalid = validateUsername(username);
  if (invalid) return { available: false, reason: invalid };

  // Single authoritative read: usernames/{username} is the uniqueness index
  // and exactly what the claim transaction enforces. We deliberately avoid a
  // collection-list query on `users` — that needs broader read permission,
  // adds latency, and a failure there would wrongly reject a free handle.
  const snapshot = await getDoc(usernameDocRef(username));
  if (snapshot.exists() && snapshot.data()?.uid !== uid) {
    return { available: false };
  }
  return { available: true };
}

export async function claimUsername(params: {
  uid: string;
  username: string;
  displayName: string;
  bio?: string;
  photoURL?: string | null;
}) {
  const username = params.username.toLowerCase();
  const invalid = validateUsername(username);
  if (invalid) throw new Error(invalid);

  await runTransaction(db, async (transaction) => {
    const usernameRef = usernameDocRef(username);
    const userRef = userDocRef(params.uid);
    const [usernameSnapshot, userSnapshot] = await Promise.all([
      transaction.get(usernameRef),
      transaction.get(userRef),
    ]);

    if (usernameSnapshot.exists() && usernameSnapshot.data()?.uid !== params.uid) {
      throw new Error("That username was just taken. Try another.");
    }

    const currentUsername = userSnapshot.data()?.username as string | null | undefined;
    if (currentUsername && currentUsername !== username) {
      transaction.delete(usernameDocRef(currentUsername));
    }

    transaction.set(usernameRef, {
      uid: params.uid,
      createdAt: serverTimestamp(),
    });
    transaction.set(
      userRef,
      {
        uid: params.uid,
        username,
        displayName: params.displayName.trim(),
        bio: params.bio?.trim() ?? "",
        photoURL: params.photoURL ?? userSnapshot.data()?.photoURL ?? null,
        lastSeen: serverTimestamp(),
        isOnline: true,
      },
      { merge: true }
    );
  });

  // The Firestore transaction above is the source of truth and has already
  // committed. Syncing the Firebase Auth profile is cosmetic — never let it
  // fail the claim (that would be a false negative).
  if (auth.currentUser?.uid === params.uid) {
    try {
      await updateProfile(auth.currentUser, {
        displayName: params.displayName.trim(),
        photoURL: params.photoURL ?? auth.currentUser.photoURL,
      });
    } catch {
      /* profile mirror is best-effort */
    }
  }
}

export async function updateProfileFields(params: {
  uid: string;
  displayName: string;
  bio: string;
  status: string;
}) {
  await updateDoc(userDocRef(params.uid), {
    displayName: params.displayName.trim(),
    bio: params.bio.trim(),
    status: params.status.trim() || "Hey there! I'm on NexTalk.",
    lastSeen: serverTimestamp(),
  });

  if (auth.currentUser?.uid === params.uid) {
    await updateProfile(auth.currentUser, {
      displayName: params.displayName.trim(),
    });
  }
}

/** Persist the request-privacy policy. Backend enforcement is future work; the
 *  field is stored now so the setting is real and migration-free later. */
export async function updateRequestPolicy(
  uid: string,
  policy: "everyone" | "friends" | "nobody"
) {
  await updateDoc(userDocRef(uid), { "privacy.requests": policy });
}

export async function uploadAvatar(uid: string, file: File) {
  const avatarRef = ref(storage, `users/${uid}/avatar`);
  await uploadBytes(avatarRef, file, { contentType: file.type });
  const photoURL = await getDownloadURL(avatarRef);

  await updateDoc(userDocRef(uid), {
    photoURL,
    lastSeen: serverTimestamp(),
  });

  if (auth.currentUser?.uid === uid) {
    await updateProfile(auth.currentUser, { photoURL });
  }

  return photoURL;
}
