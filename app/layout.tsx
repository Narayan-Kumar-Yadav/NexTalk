import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { AuthGate } from "@/components/auth/auth-gate";
import { AuthProvider } from "@/providers/AuthProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NexTalk - Connect Beyond Numbers",
    template: "%s - NexTalk",
  },
  description:
    "Username-first messaging. Find people by who they are, not their phone number.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0D12" },
  ],
  width: "device-width",
  initialScale: 1,
  // chat inputs on mobile: prevent iOS zoom-jump without disabling pinch
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${GeistSans.variable}`}
    >
      <body>
        <AuthProvider>
          <ThemeProvider>
            <AuthGate>{children}</AuthGate>
            <Toaster
              position="top-center"
              toastOptions={{
                classNames: {
                  toast:
                    "bg-surface border border-border text-foreground shadow-sm",
                },
              }}
            />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
