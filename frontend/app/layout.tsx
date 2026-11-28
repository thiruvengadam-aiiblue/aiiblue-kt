import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/providers/theme-provider";
import { QueryProvider } from "@/providers/query-provider";
import { AnimationProvider } from "@/components/ui/animation-provider";
import { Toast } from "@/components/ui/toast";
import { AuthProvider } from "@/features/auth";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { defaultMetadata } from "@/lib/seo/seo";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = defaultMetadata;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(`${geistSans.variable} ${geistMono.variable}`, "h-full antialiased")}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <AnimationProvider>
            <QueryProvider>
              <AuthProvider>{children}</AuthProvider>
            </QueryProvider>
            <Toast />
            <ServiceWorkerRegistration />
          </AnimationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
