import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";
import { Chat } from "@/features/chat";

export const metadata: Metadata = createMetadata({
  title: "Chat",
  description: "Chat with the AiiKT AI assistant.",
  path: "/chat",
});

export default function ChatPage() {
  return <Chat />;
}