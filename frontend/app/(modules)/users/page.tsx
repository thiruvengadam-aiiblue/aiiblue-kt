import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";
import { Users } from "@/features/users";

export const metadata: Metadata = createMetadata({
  title: "Users",
  description: "Manage users of the AiiKT platform.",
  path: "/users",
});

export default function UsersPage() {
  return <Users />;
}