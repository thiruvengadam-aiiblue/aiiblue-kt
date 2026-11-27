import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";
import { Settings } from "@/features/settings";

export const metadata: Metadata = createMetadata({
  title: "Settings",
  description: "Configure your AiiKT account and application settings.",
  path: "/settings",
});

export default function SettingsPage() {
  return <Settings />;
}