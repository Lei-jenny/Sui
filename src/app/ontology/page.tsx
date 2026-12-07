import type { Metadata } from "next";
import { Download } from "lucide-react";
import { classes, entities, entityConnections } from "@/lib/ontology";
import { EntityDirectory } from "./entity-directory";

export const metadata: Metadata = { title: "知识索引" };

export default function OntologyPage() {
  const entries = entities.map(({ id, label, type, aliases, description }) => {
    const { links, claims } = entityConnections(id);
    const context = [...new Set([...claims, ...links]
      .filter(({ other }) => other.type !== "source" && other.type !== "document")
      .map(({ other }) => other.label))];
    return { id, label, type, aliases, description, context, claimCount: claims.length };
  });
  const download = `${process.env.NEXT_PUBLIC_SITE_BASE_PATH ?? ""}/ontology.jsonld`;
  return (
    <div className="kb-page">
      <header className="kb-header">
        <div className="site-container kb-header-inner">
          <div>
            <p className="kb-kicker">岁家档案 / 剧情资料库</p>
            <h1>知识索引</h1>
          </div>
          <a className="kb-export" href={download} download><Download size={16} aria-hidden="true" /> 下载 JSON-LD</a>
        </div>
      </header>
      <EntityDirectory entries={entries} categories={classes} />
    </div>
  );
}