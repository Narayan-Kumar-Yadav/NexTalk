"use client";

import * as React from "react";
import { Camera, Upload } from "lucide-react";
import { toast } from "sonner";
import { updateProfileFields, uploadAvatar } from "@/lib/firebase-users";
import { useAuth } from "@/providers/AuthProvider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { initials } from "@/lib/utils";

const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

export function ProfileForm() {
  const { user, profile } = useAuth();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = React.useState(profile?.displayName ?? "");
  const [bio, setBio] = React.useState(profile?.bio ?? "");
  const [status, setStatus] = React.useState(profile?.status ?? "");
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  React.useEffect(() => {
    setDisplayName(profile?.displayName ?? "");
    setBio(profile?.bio ?? "");
    setStatus(profile?.status ?? "");
  }, [profile?.bio, profile?.displayName, profile?.status]);

  const dirty =
    displayName !== (profile?.displayName ?? "") ||
    bio !== (profile?.bio ?? "") ||
    status !== (profile?.status ?? "");

  const save = async () => {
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

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
          <AvatarFallback className="text-lg">
            {initials(displayName)}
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
            {!uploading && (profile?.photoURL ? <Camera /> : <Upload />)}
            {profile?.photoURL ? "Change avatar" : "Upload avatar"}
          </Button>
          <p className="text-xs text-subtext">Stored securely in Firebase.</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          disabled={saving}
          maxLength={50}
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
          placeholder="Hey there! I'm on NexTalk."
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
          placeholder="A line about you"
        />
      </div>

      <Button onClick={save} loading={saving} disabled={!dirty}>
        Save changes
      </Button>
    </div>
  );
}
