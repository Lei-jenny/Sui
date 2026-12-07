import type { Metadata } from "next";
import { DocumentPage } from "@/components/document-page";
import { readDocument } from "@/lib/documents";

export const metadata: Metadata = { title: "岁家十人档案" };

export default async function CharacterArchivePage() {
  return <DocumentPage code="FILE / 04" title="岁家十人档案" description="令、均、颉、黍、绩、易、年、方、夕、余的剧情与校勘。" markdown={await readDocument("sui-character-dossiers")} />;
}