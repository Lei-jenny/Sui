import type { Metadata } from "next";
import archive from "../../../content/archive-search.generated.json";
import { entities, entityType } from "@/lib/ontology";
import { SiteSearch } from "./site-search";

export const metadata: Metadata = { title: "站内搜索", description: "按名称、别名或正文查找岁家剧情、人物、物件与档案。" };

export default function SearchPage() {
  const entries = entities.map(({ id, label, type, description, aliases }) => ({ id, label, type: entityType(type), description, aliases, context: [], claimCount: 0 }));
  return (
    <div className="kb-page">
      <header className="kb-header"><div className="site-container kb-header-inner">
        <div><p className="kb-kicker">岁家档案 / 剧情资料库</p><h1>站内搜索</h1></div>
      </div></header>
      <SiteSearch entries={entries} archive={archive} />
    </div>
  );
}