"use client";

import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { useDeferredValue, useRef, useState, useSyncExternalStore } from "react";
import { createDirectoryIndex, searchArchive, searchDirectory, type ArchiveSection, type DirectoryEntry } from "@/lib/ontology-search";

const scopes = [{ id: "all", label: "全部" }, { id: "entities", label: "知识条目" }, { id: "archive", label: "档案正文" }] as const;
const eventName = "archive-lookup";
const suggested = ["春分", "均 书刀", "谋善村", "摆渡人"];
const pageSize = 8;

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(eventName, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(eventName, listener);
  };
}

function update(query: string, scope: string) {
  const url = new URL(window.location.href);
  if (query) url.searchParams.set("q", query);
  else url.searchParams.delete("q");
  if (scope !== "all") url.searchParams.set("scope", scope);
  else url.searchParams.delete("scope");
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(eventName));
}

export function SiteSearch({ entries, archive }: { entries: DirectoryEntry[]; archive: ArchiveSection[] }) {
  const input = useRef<HTMLInputElement>(null);
  const parameters = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const filters = new URLSearchParams(parameters);
  const query = filters.get("q") ?? "";
  const scope = scopes.find(item => item.id === filters.get("scope"))?.id ?? "all";
  const deferredQuery = useDeferredValue(query);
  const [limit, setLimit] = useState({ parameters: "", size: pageSize });
  const visible = limit.parameters === parameters ? limit.size : pageSize;
  const hasQuery = deferredQuery.trim().length > 0;
  const entryHits = hasQuery ? searchDirectory(createDirectoryIndex(entries), deferredQuery) : [];
  const archiveHits = hasQuery ? searchArchive(archive, deferredQuery) : [];
  const total = scope === "archive" ? archiveHits.length : scope === "entities" ? entryHits.length : entryHits.length + archiveHits.length;
  const focus = (keyword: string) => { update(keyword, "all"); input.current?.focus(); };

  return <div className="site-container kb-site-search">
    <div className="kb-search" role="search">
      <Search size={20} aria-hidden="true" />
      <input ref={input} type="search" aria-label="搜索全站" placeholder="人物、别名、章节编号，或正文里的词" value={query} onChange={event => update(event.target.value, scope)} />
      {query && <button type="button" aria-label="清空搜索" title="清空搜索" onClick={() => focus("")}><X size={20} aria-hidden="true" /></button>}
    </div>
    {!hasQuery && <div className="site-search-start">
      <h2>常查关键词</h2>
      <ul>{suggested.map(keyword => <li key={keyword}><button type="button" className="kb-button" onClick={() => focus(keyword)}>{keyword}<ArrowRight size={14} aria-hidden="true" /></button></li>)}</ul>
      <Link className="text-link" href="/ontology">按类别浏览知识索引</Link>
    </div>}
    {hasQuery && <div className="site-search-results" aria-busy={deferredQuery !== query}>
      <div className="site-search-scopes" aria-label="搜索范围">{scopes.map(item => (
        <button type="button" aria-pressed={scope === item.id} key={item.id} onClick={() => update(query, item.id)}>{item.label}</button>
      ))}</div>
      <p className="site-search-count" role="status">{total} 条结果</p>
      {total === 0 && <div className="kb-empty"><p>没有找到符合条件的条目。</p><button type="button" className="kb-button" onClick={() => focus("")}>重置搜索</button></div>}
      {scope !== "archive" && entryHits.length > 0 && <section aria-labelledby="search-entities">
        <h2 id="search-entities">知识条目</h2>
        <ul className="kb-result-list">{entryHits.slice(0, scope === "all" ? 4 : visible).map(({ entry, alias }) => (
          <li key={entry.id}><Link className="kb-result" href={`/ontology/${entry.id}`} prefetch={false}>
            <div><p className="kb-result-type">{entry.type}{alias && <span>别名：{alias}</span>}</p><h3>{entry.label}</h3>{entry.description && <p className="kb-result-summary">{entry.description}</p>}</div>
            <ArrowRight size={18} aria-hidden="true" />
          </Link></li>
        ))}</ul>
        {scope === "all" && entryHits.length > 4 && <button type="button" className="kb-button kb-more" onClick={() => update(query, "entities")}>查看全部 {entryHits.length} 条</button>}
      </section>}
      {scope !== "entities" && archiveHits.length > 0 && <section aria-labelledby="search-archive">
        <h2 id="search-archive">档案正文</h2>
        <ul className="kb-result-list">{archiveHits.slice(0, scope === "all" ? 5 : visible).map(({ section, excerpt, subheading }) => (
          <li key={section.id}><Link className="kb-result" href={section.href} prefetch={false}>
            <div><p className="kb-result-type">{section.title}</p><h3>{section.heading}</h3>{subheading && <p className="kb-result-note">{subheading}</p>}<p className="kb-result-summary">{excerpt}</p></div>
            <ArrowRight size={18} aria-hidden="true" />
          </Link></li>
        ))}</ul>
        {scope === "all" && archiveHits.length > 5 && <button type="button" className="kb-button kb-more" onClick={() => update(query, "archive")}>查看全部 {archiveHits.length} 条</button>}
      </section>}
      {scope !== "all" && total > visible && <button type="button" className="kb-button kb-more" onClick={() => setLimit({ parameters, size: visible + pageSize })}>显示更多</button>}
    </div>}
  </div>;
}