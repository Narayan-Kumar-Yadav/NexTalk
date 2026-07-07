"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Upload,
  Copy,
  Check,
  QrCode,
  Share2,
  Calendar,
  AtSign,
} from "lucide-react";
import { toast } from "sonner";
import { updateProfileFields, uploadAvatar } from "@/lib/firebase-users";
import { useAuth } from "@/providers/AuthProvider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { initials } from "@/lib/utils";
import { LogoMark } from "@/components/brand/logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

export function ProfilePanel() {
  const { user, profile, isLoading } = useAuth();
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  
  // Modals state
  const [qrOpen, setQrOpen] = React.useState(false);
  const [copiedUsername, setCopiedUsername] = React.useState(false);
  const [sharedProfile, setSharedProfile] = React.useState(false);

  // Sync state once profile is loaded
  React.useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName ?? "");
      setBio(profile.bio ?? "");
      setStatus(profile.status ?? "");
    }
  }, [profile]);

  const dirty =
    displayName !== (profile?.displayName ?? "") ||
    bio !== (profile?.bio ?? "") ||
    status !== (profile?.status ?? "");

  const handleSave = async () => {
    if (!user) return;
    if (displayName.trim().length < 2) {
      toast.error("Display name needs at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      await updateProfileFields({
        uid: user.uid,
        displayName,
        bio,
        status,
      });
      toast.success("Profile updated.");
    } catch {
      toast.error("Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const onAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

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

    setUploading(true);
    try {
      await uploadAvatar(user.uid, file);
      toast.success("Avatar updated.");
    } catch {
      toast.error("Could not upload your avatar.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const copyUsername = () => {
    if (!profile?.username) return;
    navigator.clipboard.writeText(profile.username);
    setCopiedUsername(true);
    toast.success("Username copied to clipboard.");
    setTimeout(() => setCopiedUsername(false), 2000);
  };

  const shareProfile = () => {
    if (!profile?.username) return;
    const profileLink = `https://nextalk.app/user/${profile.username}`;
    navigator.clipboard.writeText(profileLink);
    setSharedProfile(true);
    toast.success("Profile link copied to clipboard.");
    setTimeout(() => setSharedProfile(false), 2000);
  };

  const formattedJoinedDate = React.useMemo(() => {
    if (!profile?.createdAt) return "Joined recently";
    try {
      const date = profile.createdAt.toDate();
      return `Joined ${date.toLocaleDateString(undefined, { month: "long", year: "numeric" })}`;
    } catch {
      return "Joined recently";
    }
  }, [profile?.createdAt]);

  if (isLoading || !profile) {
    return (
      <div className="scrollbar-thin w-full overflow-y-auto">
        <div className="mx-auto max-w-[820px] px-6 py-8">
          <Skeleton className="mb-6 h-5 w-28" />
          <Skeleton className="h-8 w-44" />
          <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-7 space-y-6">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
            <div className="md:col-span-5">
              <Skeleton className="h-[320px] w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="scrollbar-thin w-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-[820px] px-4 py-6 sm:px-6 sm:py-8">
        
        <Link
          href="/chat"
          className="mb-6 inline-flex items-center gap-1.5 rounded-md text-[13px] text-subtext transition-colors hover:text-foreground focus-ring"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to chats
        </Link>

        <h1 className="font-display text-2xl font-bold tracking-tight mb-8">
          Public Identity
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: Profile Editing Form */}
          <div className="md:col-span-7 space-y-6 rounded-xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold">Edit Profile</h2>

            {/* Avatar uploader */}
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
                <AvatarFallback className="text-lg">
                  {initials(displayName || profile.displayName)}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-2">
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
                  loading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {!uploading && (profile?.photoURL ? <Camera className="h-4 w-4 mr-2" /> : <Upload className="h-4 w-4 mr-2" />)}
                  {profile?.photoURL ? "Change avatar" : "Upload avatar"}
                </Button>
                <p className="text-[11px] text-subtext">Stored securely in Firebase Storage.</p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="displayName">Display name</Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  disabled={saving}
                  maxLength={50}
                  placeholder="Your display name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>
                <Input
                  id="status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  disabled={saving}
                  maxLength={80}
                  placeholder="What's on your mind?"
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
                  disabled={saving}
                  placeholder="Tell people about yourself..."
                  className="resize-none min-h-[90px]"
                />
              </div>

              <div className="pt-2">
                <Button onClick={handleSave} loading={saving} disabled={!dirty} className="w-full sm:w-auto">
                  Save Changes
                </Button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Profile Preview Card */}
          <div className="md:col-span-5 space-y-4">
            <h2 className="text-sm font-semibold px-1">Live Preview</h2>
            
            {/* The Preview Card */}
            <div className="relative overflow-hidden rounded-xl border border-border bg-surface shadow-md">
              {/* Cover Banner Mock */}
              <div className="h-20 bg-gradient-to-r from-primary/30 via-primary/10 to-primary/40" />

              <div className="px-5 pb-5">
                {/* Avatar positioning */}
                <div className="relative -mt-9 mb-3">
                  <Avatar className="h-16 w-16 ring-4 ring-surface">
                    {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
                    <AvatarFallback className="text-base font-semibold">
                      {initials(displayName || profile.displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute bottom-0 left-12 h-4.5 w-4.5 rounded-full border-4 border-surface bg-primary" />
                </div>

                {/* Profile Details */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-base font-bold tracking-tight truncate">
                      {displayName || profile.displayName || "Display Name"}
                    </span>
                  </div>
                  
                  <div className="flex items-center text-xs text-subtext font-medium">
                    <AtSign className="mr-0.5 h-3 w-3" />
                    <span>{profile.username || "username"}</span>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-subtext pt-0.5">
                    <Calendar className="h-3 w-3" />
                    <span>{formattedJoinedDate}</span>
                  </div>

                  {status && (
                    <div className="inline-block mt-2 px-2.5 py-1 rounded-md bg-muted/60 text-xs text-foreground/90 max-w-full truncate">
                      💭 {status}
                    </div>
                  )}

                  {bio ? (
                    <p className="text-xs text-foreground/80 leading-relaxed pt-2 border-t border-border mt-3">
                      {bio}
                    </p>
                  ) : (
                    <p className="text-xs text-subtext italic leading-relaxed pt-2 border-t border-border mt-3">
                      No bio specified. Edit profile to write something.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions Container */}
            <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between font-normal text-xs"
                onClick={copyUsername}
              >
                <span className="text-subtext">Copy Username</span>
                <span className="flex items-center font-medium gap-1 text-foreground">
                  @{profile.username}
                  {copiedUsername ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                </span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between font-normal text-xs"
                onClick={shareProfile}
              >
                <span className="text-subtext">Share Profile</span>
                <span className="flex items-center font-medium gap-1 text-foreground">
                  Copy Link
                  {sharedProfile ? <Check className="h-3.5 w-3.5 text-primary" /> : <Share2 className="h-3.5 w-3.5" />}
                </span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between font-normal text-xs"
                onClick={() => setQrOpen(true)}
              >
                <span className="text-subtext">QR Code</span>
                <span className="flex items-center font-medium gap-1 text-foreground">
                  Show Code
                  <QrCode className="h-3.5 w-3.5" />
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-[360px] p-6 flex flex-col items-center">
          <DialogTitle className="text-center">Scan QR Code</DialogTitle>
          <DialogDescription className="text-center text-xs mb-3">
            Scan with your device camera to claim this handle on NexTalk.
          </DialogDescription>
          
          <div className="p-4 rounded-2xl bg-white border border-border flex items-center justify-center shadow-inner relative">
            {/* Handcrafted vector mockup of a QR code using standard SVG grid lines */}
            <svg
              viewBox="0 0 100 100"
              className="h-44 w-44"
              fill="none"
              stroke="#0B0D12"
              strokeWidth="4"
              strokeLinecap="square"
            >
              {/* Top Left Finder Pattern */}
              <path d="M5 5 h20 v20 h-20 z" fill="#0B0D12" />
              <path d="M9 9 h12 v12 h-12 z" fill="#fff" />
              <path d="M13 13 h4 v4 h-4 z" fill="#0B0D12" />

              {/* Top Right Finder Pattern */}
              <path d="M75 5 h20 v20 h-20 z" fill="#0B0D12" />
              <path d="M79 9 h12 v12 h-12 z" fill="#fff" />
              <path d="M83 13 h4 v4 h-4 z" fill="#0B0D12" />

              {/* Bottom Left Finder Pattern */}
              <path d="M5 75 h20 v20 h-20 z" fill="#0B0D12" />
              <path d="M9 79 h12 v12 h-12 z" fill="#fff" />
              <path d="M13 83 h4 v4 h-4 z" fill="#0B0D12" />

              {/* QR Pattern Blocks */}
              <path d="M35 10 h5 M45 10 h10 M60 10 h5" />
              <path d="M35 20 h15 M55 20 h10" />
              <path d="M5 35 v15 M15 35 v10 M25 35 v15" />
              <path d="M35 35 h5 v5 h-5 z M45 35 h15 M65 35 h10" />
              
              <path d="M35 45 h10 M50 45 h15 M70 45 v10" />
              <path d="M35 55 h5 M45 55 h25 M75 55 h10" />
              
              <path d="M5 60 h10 M20 60 h5" />
              <path d="M35 65 h15 M55 65 h10" />
              
              <path d="M35 75 h5 M45 75 h15" />
              <path d="M35 85 h20 M60 85 h5" />
              <path d="M35 95 h10 M50 95 h15" />
              
              {/* Bottom Right Alignment block */}
              <path d="M83 83 h4 v4 h-4 z" fill="#0B0D12" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-10 w-10 rounded-xl bg-surface border-2 border-border flex items-center justify-center shadow-lg">
                <LogoMark className="h-5 w-5" />
              </div>
            </div>
          </div>
          
          <div className="mt-4 text-center">
            <span className="text-sm font-bold block">@{profile.username}</span>
            <span className="text-[11px] text-subtext">{profile.displayName}</span>
          </div>

          <div className="mt-4 w-full">
            <Button className="w-full" variant="outline" size="sm" onClick={() => setQrOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
