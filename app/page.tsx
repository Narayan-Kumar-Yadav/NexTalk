"use client";

import * as React from "react";
import Link from "next/link";
import { AtSign, Lock, Zap, MessagesSquare } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: AtSign,
    title: "Username-first",
    body: "People find you by who you are — @yourname — never by a phone number.",
  },
  {
    icon: Zap,
    title: "Actually instant",
    body: "Typing indicators, delivery ticks and read receipts over a live socket connection.",
  },
  {
    icon: Lock,
    title: "Private by design",
    body: "No contact-list scraping, no number harvesting. You choose exactly who can reach you.",
  },
  {
    icon: MessagesSquare,
    title: "Rich conversations",
    body: "Replies, edits, images and files — the essentials, without the clutter.",
  },
] as const;

export default function LandingPage() {
  React.useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const video = document.getElementById("hero-video") as HTMLVideoElement | null;
    if (mediaQuery.matches && video) {
      video.remove();
    }
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* hero */}
        <section className="relative overflow-hidden w-full border-b border-border/40 bg-background">
          {/* Background Video Layer */}
          <div className="absolute inset-0 z-0">
            {/* Poster fallback image */}
            <img
              src="/hero-bg-poster.png"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000"
              id="hero-poster"
            />
            {/* The Video itself */}
            <video
              src="/hero-bg.mp4"
              poster="/hero-bg-poster.png"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
              tabIndex={-1}
              className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 opacity-0"
              id="hero-video"
              onPlay={(e) => {
                const isMobile = window.matchMedia("(max-width: 640px)").matches;
                e.currentTarget.style.opacity = isMobile ? "0.35" : "0.55";
                const poster = document.getElementById("hero-poster");
                if (poster) {
                  poster.style.opacity = "0";
                }
              }}
            />
            
            {/* Layer 1: Black transparent overlay (35-45% opacity) */}
            <div className="absolute inset-0 bg-black/45 z-[1]" />

            {/* Layer 2: Soft radial gradient (Center brighter, Edges darker) */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,rgba(11,13,18,0.75)_80%)] dark:bg-[radial-gradient(circle_at_center,transparent_20%,rgba(11,13,18,0.95)_90%)] z-[2]" />
            
            {/* Soft Blur Overlay */}
            <div className="absolute inset-0 backdrop-blur-[1.5px] z-[3]" />
          </div>

          <div className="relative z-10 mx-auto max-w-[1040px] px-6 pb-20 pt-24 md:pt-32">
            <div className="max-w-[560px] animate-fade-up">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Connect Beyond Numbers
              </p>
              <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight md:text-5xl bg-clip-text text-transparent bg-gradient-to-r from-white via-white/90 to-primary">
                Messaging that starts with a name, not a number.
              </h1>
              <p className="mt-5 max-w-[460px] text-[15px] leading-relaxed text-white/70">
                NexTalk is a real-time chat platform where your username is your
                identity. Share it anywhere, talk to anyone — your phone number
                stays yours.
              </p>
              <div className="mt-8 flex items-center gap-3">
                <Button size="lg" asChild>
                  <Link href="/register">Claim your username</Link>
                </Button>
                <Button size="lg" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" asChild>
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* features */}
        <section className="border-t border-border bg-surface/30">
          <div className="mx-auto grid max-w-[1040px] gap-6 px-6 py-20 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="group flex gap-4 rounded-xl border border-border/50 bg-background/30 hover:bg-background/80 hover:border-primary/20 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/[0.02]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background group-hover:border-primary/20 group-hover:bg-primary/5 transition-all">
                  <Icon className="h-4.5 w-4.5 text-primary group-hover:scale-110 transition-transform" />
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold text-foreground group-hover:text-primary transition-colors">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-subtext">
                    {body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* privacy + realtime strip */}
        <section className="mx-auto max-w-[1040px] px-6 py-20">
          <div className="flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-[420px]">
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                Your number is nobody&apos;s business.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-subtext">
                Every messaging app asks for your phone number. NexTalk never
                does — accounts are built on usernames, secured by Google or
                email, and presence is something you control.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-5 py-4">
              <LogoMark className="h-8 w-8" />
              <div>
                <p className="text-sm font-medium">@you</p>
                <p className="text-xs text-subtext">
                  is all anyone needs to reach you
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1040px] flex-col gap-3 px-6 py-8 text-xs text-subtext sm:flex-row sm:items-center sm:justify-between">
          <p>
            Built by{" "}
            <a
              href="https://github.com/Narayan-Kumar-Yadav"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Narayan Kumar Yadav
            </a>
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/Narayan-Kumar-Yadav"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/narayan-kumar-yadav-"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
