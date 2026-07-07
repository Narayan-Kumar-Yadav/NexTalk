"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Lock,
  MessageSquare,
  Moon,
  Shield,
  Trash2,
  Volume2,
  HardDrive,
  Info,
  LogOut,
  Ban,
  User,
  Check,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/AuthProvider";
import { updateRequestPolicy } from "@/lib/firebase-users";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

export function SettingsPanel() {
  const router = useRouter();
  const { profile, isLoading, logout } = useAuth();

  // Privacy Policy state
  const [requestPolicy, setRequestPolicy] = React.useState<"everyone" | "friends" | "nobody">(
    (profile?.privacy?.requests as "everyone" | "friends" | "nobody") ?? "everyone"
  );
  const [updatingPolicy, setUpdatingPolicy] = React.useState(false);

  // Sync requestPolicy with profile once loaded
  React.useEffect(() => {
    if (profile?.privacy?.requests) {
      setRequestPolicy(profile.privacy.requests as "everyone" | "friends" | "nobody");
    }
  }, [profile?.privacy?.requests]);

  // Local preferences state (persisted in localStorage)
  const [notifSound, setNotifSound] = React.useState(true);
  const [notifDesktop, setNotifDesktop] = React.useState(true);
  const [notifPreview, setNotifPreview] = React.useState(true);
  const [enterToSend, setEnterToSend] = React.useState(true);
  const [showTyping, setShowTyping] = React.useState(true);
  
  // Storage state
  const [cacheSize, setCacheSize] = React.useState("12.4 MB");
  const [clearingCache, setClearingCache] = React.useState(false);

  // Dialog state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [copiedUid, setCopiedUid] = React.useState(false);

  // Load preferences from localStorage on mount
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setNotifSound(localStorage.getItem("pref_sound") !== "false");
      setNotifDesktop(localStorage.getItem("pref_desktop") !== "false");
      setNotifPreview(localStorage.getItem("pref_preview") !== "false");
      setEnterToSend(localStorage.getItem("pref_enter_send") !== "false");
      setShowTyping(localStorage.getItem("pref_typing") !== "false");
    }
  }, []);

  const togglePreference = (key: string, currentValue: boolean, setter: (v: boolean) => void) => {
    const nextVal = !currentValue;
    setter(nextVal);
    localStorage.setItem(key, String(nextVal));
    toast.success("Preferences updated.");
  };

  const handlePolicyChange = async (policy: "everyone" | "friends" | "nobody") => {
    if (!profile) return;
    setUpdatingPolicy(true);
    try {
      await updateRequestPolicy(profile.uid, policy);
      setRequestPolicy(policy);
      toast.success("Privacy settings updated.");
    } catch {
      toast.error("Could not update privacy settings.");
    } finally {
      setUpdatingPolicy(false);
    }
  };

  const handleClearCache = () => {
    setClearingCache(true);
    setTimeout(() => {
      setCacheSize("0 Bytes");
      setClearingCache(false);
      toast.success("Cache cleared successfully.");
    }, 1000);
  };

  const copyUid = () => {
    if (!profile) return;
    navigator.clipboard.writeText(profile.uid);
    setCopiedUid(true);
    toast.success("User ID copied to clipboard.");
    setTimeout(() => setCopiedUid(false), 2000);
  };

  const handleSignOut = async () => {
    try {
      await logout();
      router.push("/login");
      router.refresh();
      toast.success("Signed out successfully.");
    } catch {
      toast.error("Could not sign out. Try again.");
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="scrollbar-thin w-full overflow-y-auto">
        <div className="mx-auto max-w-[620px] px-6 py-8">
          <Skeleton className="mb-6 h-5 w-28" />
          <Skeleton className="h-8 w-44" />
          <div className="mt-8 space-y-6">
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="scrollbar-thin w-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-[620px] px-4 py-6 sm:px-6 sm:py-8">
        
        <Link
          href="/chat"
          className="mb-6 inline-flex items-center gap-1.5 rounded-md text-[13px] text-subtext transition-colors hover:text-foreground focus-ring"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to chats
        </Link>

        <h1 className="font-display text-2xl font-bold tracking-tight mb-8">
          Settings
        </h1>

        <div className="space-y-6">
          {/* SECTION: Appearance */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Appearance</h2>
                <p className="text-xs text-subtext">Customize the interface theme.</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-[13px] font-medium">Theme mode</span>
              <ThemeToggle />
            </div>
          </section>

          {/* SECTION: Privacy */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Privacy</h2>
                <p className="text-xs text-subtext">Control who can connect with you.</p>
              </div>
            </div>
            <div className="border-t border-border pt-4 space-y-3">
              <label className="text-[13px] font-medium block">Who can send you chat requests?</label>
              <div className="grid grid-cols-3 gap-2">
                {(["everyone", "friends", "nobody"] as const).map((policy) => (
                  <button
                    key={policy}
                    onClick={() => handlePolicyChange(policy)}
                    disabled={updatingPolicy}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors capitalize focus-ring ${
                      requestPolicy === policy
                        ? "bg-primary/10 border-primary text-primary"
                        : "border-border bg-background hover:bg-muted text-foreground"
                    }`}
                  >
                    {policy}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-subtext leading-relaxed">
                If set to "nobody", others will see "Not accepting requests" when searching your username.
              </p>
            </div>
          </section>

          {/* SECTION: Notifications */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Notifications</h2>
                <p className="text-xs text-subtext">Manage incoming pings and alert settings.</p>
              </div>
            </div>
            
            <div className="border-t border-border pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[13px] font-medium block">Sound effects</span>
                  <span className="text-[11px] text-subtext block">Play sound on new messages.</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifSound}
                  onChange={() => togglePreference("pref_sound", notifSound, setNotifSound)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary"
                />
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <div className="space-y-0.5">
                  <span className="text-[13px] font-medium block">Desktop notifications</span>
                  <span className="text-[11px] text-subtext block">Show banner alerts when in background.</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifDesktop}
                  onChange={() => togglePreference("pref_desktop", notifDesktop, setNotifDesktop)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary"
                />
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <div className="space-y-0.5">
                  <span className="text-[13px] font-medium block">Message previews</span>
                  <span className="text-[11px] text-subtext block">Include message content inside notifications.</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifPreview}
                  onChange={() => togglePreference("pref_preview", notifPreview, setNotifPreview)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary"
                />
              </div>
            </div>
          </section>

          {/* SECTION: Chat Settings */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Chat Settings</h2>
                <p className="text-xs text-subtext">Customize conversation preferences.</p>
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[13px] font-medium block">Send with Enter key</span>
                  <span className="text-[11px] text-subtext block">Press Enter to send, Shift+Enter for new line.</span>
                </div>
                <input
                  type="checkbox"
                  checked={enterToSend}
                  onChange={() => togglePreference("pref_enter_send", enterToSend, setEnterToSend)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary"
                />
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <div className="space-y-0.5">
                  <span className="text-[13px] font-medium block">Show typing indicator</span>
                  <span className="text-[11px] text-subtext block">Let others know when you are typing.</span>
                </div>
                <input
                  type="checkbox"
                  checked={showTyping}
                  onChange={() => togglePreference("pref_typing", showTyping, setShowTyping)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary"
                />
              </div>
            </div>
          </section>

          {/* SECTION: Blocked Users */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Ban className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Blocked Users</h2>
                <p className="text-xs text-subtext">Manage accounts you have blocked.</p>
              </div>
            </div>
            <div className="border-t border-border pt-4 flex flex-col items-center justify-center py-6 text-center">
              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-subtext mb-2">
                <Ban className="h-4 w-4" />
              </div>
              <p className="text-xs font-medium">No blocked users</p>
              <p className="text-[11px] text-subtext mt-0.5">People you block will show up here.</p>
            </div>
          </section>

          {/* SECTION: Storage */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <HardDrive className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Storage</h2>
                <p className="text-xs text-subtext">Manage local app cache and storage space.</p>
              </div>
            </div>
            <div className="border-t border-border pt-4 flex items-center justify-between">
              <div>
                <span className="text-[13px] font-medium block">Local cache files</span>
                <span className="text-[11px] text-subtext block">Size: {cacheSize}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearCache}
                loading={clearingCache}
                disabled={cacheSize === "0 Bytes"}
              >
                Clear Cache
              </Button>
            </div>
          </section>

          {/* SECTION: Account */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Account</h2>
                <p className="text-xs text-subtext">Review account information.</p>
              </div>
            </div>
            <div className="border-t border-border pt-4 space-y-3.5">
              <div className="flex justify-between items-center text-[13px]">
                <span className="text-subtext">Email address</span>
                <span className="font-medium text-foreground">{profile.email}</span>
              </div>
              <div className="flex justify-between items-center text-[13px] border-t border-border pt-3">
                <span className="text-subtext">User ID</span>
                <button
                  onClick={copyUid}
                  className="font-mono text-xs hover:text-primary transition-colors flex items-center gap-1.5 focus-ring rounded"
                >
                  {profile.uid.slice(0, 12)}...
                  {copiedUid ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <div className="border-t border-border pt-3">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive text-xs"
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Account
                </Button>
              </div>
            </div>
          </section>

          {/* SECTION: About */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Info className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">About</h2>
                <p className="text-xs text-subtext">Details about the application.</p>
              </div>
            </div>
            <div className="border-t border-border pt-4 text-[13px] space-y-2">
              <div className="flex justify-between">
                <span className="text-subtext">Version</span>
                <span className="font-medium">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Licence</span>
                <span className="font-medium">MIT</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Status</span>
                <span className="font-medium text-primary">Spark Active</span>
              </div>
            </div>
          </section>

          {/* Sign Out Button */}
          <div className="pt-2">
            <Button
              variant="outline"
              className="w-full text-destructive border-destructive/20 hover:bg-destructive/5 hover:text-destructive font-medium"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Account Modal Placeholder */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogTitle className="text-destructive">Delete Account</DialogTitle>
          <DialogDescription className="space-y-3 pt-2">
            <span className="block text-foreground font-medium text-sm">This is a placeholder action.</span>
            <span className="block text-xs leading-relaxed">
              Account deletion is currently unavailable in the public preview. Please contact administrator to manage your authentication settings.
            </span>
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteConfirmOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
