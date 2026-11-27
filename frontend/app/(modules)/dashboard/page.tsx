import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";
import { Dashboard } from "@/features/dashboard";

export const metadata: Metadata = createMetadata({
  title: "Dashboard",
  description: "Overview of your AiiKT workspace and activity.",
  path: "/dashboard",
});

export default function DashboardPage() {
  return <Dashboard />;
}