import type { Metadata } from "next";
import { createMetadata } from "@/lib/seo/seo";
import { AIKnowledge } from "@/features/ai-knowledge";

export const metadata: Metadata = createMetadata({
  title: "AI Knowledge",
  description: "Manage AI knowledge projects, documents, and repositories.",
  path: "/ai-knowledge",
});

export default function AIKnowledgePage() {
  return <AIKnowledge />;
}