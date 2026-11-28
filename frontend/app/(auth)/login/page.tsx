import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";
import { LoginForm } from "@/features/auth";

export const metadata: Metadata = createMetadata({
  title: "Login",
  description: "Sign in to your AiiKT account.",
  path: "/login",
});

export default function LoginPage() {
  return <LoginForm />;
}