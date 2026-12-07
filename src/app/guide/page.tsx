import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";
import { readDocument } from "@/lib/documents";

export const metadata: Metadata = { title: "前文逐节点剧情指南" };

export default async function GuidePage() {
  return <DocumentPage code="FILE / 02" title="前文逐节点剧情指南" description="从《洪炉示岁》到《相见欢》的六部主干前作，以及《春分》六篇。" markdown={await readDocument("sui-prequel-guide")} />;
}
