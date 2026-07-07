"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AtSign, Camera, Check, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";
import {
  claimUsername,
  isUsernameAvailable,
  uploadAvatar,
  validateUsername,
} from "@/lib/firebase-users";
import { cn, initials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Availability = "idle" | "checking" | "available" | "taken" | "invalid";

const STEPS = ["Username", "Profile"] as const;
const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

export function OnboardingFlow() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [step, setStep] = React.useState(0);
  const [username, setUsername] = React.useState(profile?.username ?? "");
  const [displayName, setDisplayName] = React.useState(
    profile?.displayName ?? user?.displayName ?? ""
  );
  const [bio, setBio] = React.useState(profile?.bio ?? "");
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [invalidReason, setInvalidReason] = React.useState<string | null>(null);
  const [availability, setAvailability] = React.useState<Availability>("idle");

  React.useEffect(() => {
    if (!displayName && (profile?.displayName || user?.displayName)) {
      setDisplayName(profile?.displayName ?? user?.displayName ?? "");
    }
  }, [displayName, profile?.displayName, user?.displayName]);

  React.useEffect(() => {
    if (!avatarPreview) return;
    return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const debounced = useDebounce(username, 300);
  const photoURL = avatarPreview ?? profile?.photoURL ?? user?.photoURL ?? null;

  React.useEffect(() => {
    if (!user) return;

    if (!debounced) {
      setAvailability("idle");
      setInvalidReason(null);
      return;
    }

    const invalid = validateUsername(debounced);
    if (invalid) {
      setAvailability("invalid");
      setInvalidReason(invalid);
      return;
    }

    let cancelled = false;
    setInvalidReason(null);
    setAvailability("checking");

    isUsernameAvailable(debounced, user.uid)
      .then((result) => {
        if (cancelled) return;
        if (result.available) {
          setAvailability("available");
          return;
        }
        setAvailability(result.reason ? "invalid" : "taken");
        setInvalidReason(result.reason ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setAvailability("invalid");
          setInvalidReason("Could not check availability. Try again.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, user]);

  const canContinue = availability === "available" && username === debounced;

  const onAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file for your avatar.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Keep avatars under 3 MB.");
      event.target.value = "";
      return;
    }

    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const finish = async () => {
    if (!user) return;
    if (!displayName.trim() || displayName.trim().length < 2) {
      toast.error("Add a display name with at least 2 characters.");
      return;
    }

    setSubmitting(true);
    try {
      // Claim the username FIRST. Avatar upload uses Firebase Storage, which
      // may be unprovisioned on the Spark plan — that must never block the
      // core onboarding step. We upload only after the handle is secured, and
      // treat any Storage error as non-fatal.
      let uploadedPhotoURL = profile?.photoURL ?? user.photoURL;

      await claimUsername({
        uid: user.uid,
        username,
        displayName: displayName.trim(),
        bio,
        photoURL: uploadedPhotoURL,
      });

      if (avatarFile) {
        try {
          uploadedPhotoURL = await uploadAvatar(user.uid, avatarFile);
        } catch {
          toast.message("Username claimed — we couldn't upload your photo.", {
            description: "You can add one later from Settings.",
          });
        }
      }

      toast.success("Welcome to NexTalk.");
      router.push("/chat");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save your profile.";
      if (message.toLowerCase().includes("username")) {
        setStep(0);
        setAvailability("taken");
      }
      toast.error(message);
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[400px]">
      <div className="mb-8 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((label, i) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition-colors duration-200",
                  i < step
                    ? "bg-primary text-primary-foreground"
                    : i === step
                      ? "border-2 border-primary text-primary"
                      : "border border-border text-subtext"
                )}
              >
                {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span
                className={cn(
                  "text-[13px] font-medium",
                  i === step ? "text-foreground" : "text-subtext"
                )}
              >
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className="h-px flex-1 bg-border" aria-hidden />
            )}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === 0 ? (
          <motion.div
            key="username"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="space-y-6"
          >
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-semibold tracking-tight">
                Claim your username
              </h1>
              <p className="text-sm text-subtext">
                This is how people find you. No phone number needed.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <AtSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtext" />
                <Input
                  id="username"
                  value={username}
                  onChange={(event) =>
                    setUsername(
                      event.target.value.toLowerCase().replace(/\s/g, "")
                    )
                  }
                  placeholder="username"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={20}
                  className="pl-9 pr-9"
                  aria-invalid={
                    availability === "taken" || availability === "invalid"
                  }
                  aria-describedby="username-status"
                />
                 <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {availability === "checking" && (
                    <Loader2 className="h-4 w-4 animate-spin text-subtext animate-in fade-in duration-200" />
                  )}
                  {availability === "available" && (
                    <Check className="h-4 w-4 text-primary animate-in zoom-in-75 duration-200" />
                  )}
                  {(availability === "taken" || availability === "invalid") && (
                    <X className="h-4 w-4 text-destructive animate-in zoom-in-75 duration-200" />
                  )}
                </span>
              </div>
              <p
                id="username-status"
                role="status"
                className={cn(
                  "min-h-[18px] text-xs transition-all duration-200 animate-in fade-in slide-in-from-top-0.5",
                  availability === "available" && "text-primary",
                  (availability === "taken" || availability === "invalid") &&
                    "text-destructive",
                  (availability === "idle" || availability === "checking") &&
                    "text-subtext"
                )}
              >
                {availability === "available" &&
                  `@${username} is yours if you want it`}
                {availability === "taken" && "That username is taken"}
                {availability === "invalid" && invalidReason}
                {availability === "idle" &&
                  "4-20 characters. Lowercase letters, numbers, underscores."}
                {availability === "checking" && "Checking..."}
              </p>
            </div>

            <Button
              className="w-full"
              disabled={!canContinue}
              onClick={() => setStep(1)}
            >
              Continue
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="profile"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="space-y-6"
          >
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-semibold tracking-tight">
                Set up your profile
              </h1>
              <p className="text-sm text-subtext">
                How you&apos;ll appear as{" "}
                <span className="font-medium text-foreground">@{username}</span>
              </p>
            </div>

            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                {photoURL && <AvatarImage src={photoURL} alt="" />}
                <AvatarFallback className="text-lg">
                  {initials(displayName || profile?.displayName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={onAvatarChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {photoURL ? <Camera /> : <Upload />}
                  {photoURL ? "Change photo" : "Upload photo"}
                </Button>
                <p className="text-xs leading-relaxed text-subtext">
                  Square images under 3 MB look best.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Your name"
                disabled={submitting}
                maxLength={50}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="bio">Bio</Label>
                <span className="text-[11px] tabular-nums text-subtext">
                  {bio.length}/160
                </span>
              </div>
              <Textarea
                id="bio"
                value={bio}
                onChange={(event) => setBio(event.target.value.slice(0, 160))}
                placeholder="A line about you (optional)"
                disabled={submitting}
              />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(0)}
                disabled={submitting}
              >
                Back
              </Button>
              <Button className="flex-1" loading={submitting} onClick={finish}>
                Enter NexTalk
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
