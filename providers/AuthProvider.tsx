"use client";

import * as React from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { profileFromSnapshot, userDocRef } from "@/lib/firebase-users";
import type { UserProfile } from "@/types/user-profile";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  needsOnboarding: boolean;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = React.useState(true);
  const [profileLoading, setProfileLoading] = React.useState(false);

  React.useEffect(() => {
    return onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setProfile(null);
      setAuthLoading(false);

      if (!nextUser) {
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      await setDoc(
        userDocRef(nextUser.uid),
        {
          uid: nextUser.uid,
          email: nextUser.email,
          displayName:
            nextUser.displayName?.trim() ||
            nextUser.email?.split("@")[0] ||
            "New user",
          photoURL: nextUser.photoURL,
          lastSeen: serverTimestamp(),
          isOnline: true,
        },
        { merge: true }
      );
    });
  }, []);

  React.useEffect(() => {
    if (!user) return;

    return onSnapshot(doc(db, "users", user.uid), (snapshot) => {
      setProfile(profileFromSnapshot(snapshot));
      setProfileLoading(false);
    });
  }, [user]);

  const logout = React.useCallback(async () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      await setDoc(
        userDocRef(currentUser.uid),
        {
          lastSeen: serverTimestamp(),
          isOnline: false,
        },
        { merge: true }
      );
    }
    await signOut(auth);
  }, []);

  const isLoading = authLoading || profileLoading;
  const isAuthenticated = Boolean(user);
  const needsOnboarding = isAuthenticated && !profile?.username;

  const value = React.useMemo(
    () => ({
      user,
      profile,
      isLoading,
      isAuthenticated,
      needsOnboarding,
      logout,
    }),
    [isAuthenticated, isLoading, logout, needsOnboarding, profile, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = React.useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}
