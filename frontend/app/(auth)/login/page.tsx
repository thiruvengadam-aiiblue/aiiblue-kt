import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";

export const metadata: Metadata = createMetadata({
  title: "Login",
  description: "Sign in to your AiiKT account.",
  path: "/login",
});

export default function LoginPage() {
  return null;
}