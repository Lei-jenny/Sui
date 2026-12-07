"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";
import { createDirectoryIndex, searchDirectory, type DirectoryEntry } from "@/lib/ontology-search";

type Category = { id: string; label: string };
const pageSize = 12;
const filterEvent = "ontology-filter";
const shortcuts = ["chongyue", "wang", "a-death-in-chunfen", "historians-knife"];

function subscribeToFilters(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(filterEvent, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(filterEvent, listener);
  };
}

function updateFilters(query: string, category: string, visible = pageSize) {
  const url = new URL(window.location.href);
  for (const [key, value] of [["q", query], ["type", category], ["shown", visible > pageSize ? String(visible) : ""]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(filterEvent));
}

export function EntityDirectory({ entries, categories }: { entries: DirectoryEntry[]; categories: Category[] }) {
  const searchInput = useRef<HTMLInputElement>(null);
  const resultsTitle = useRef<HTMLHeadingElement>(null);
  const locationSearch = useSyncExternalStore(subscribeToFilters, () => window.location.search, () => "");
  const filters = new URLSearchParams(locationSearch);
  const query = filters.get("q") ?? "";
  const category = categories.find(({ id }) => id === filters.get("type"));
  const categoryId = category?.id ?? "";
  const requested = Number(filters.get("shown"));
  const visible = Number.isSafeInteger(requested) ? Math.max(pageSize, requested) : pageSize;
  const matches = searchDirectory(createDirectoryIndex(entries), query);
  const hits = category ? matches.filter(row => row.entry.type === categoryId) : matches;
  const totals = new Map<string, number>();
  for (const { entry } of matches) totals.set(entry.type, (totals.get(entry.type) ?? 0) + 1);
  const facets = [{ id: "", label: "全部条目", count: matches.length }, ...categories.map(item => ({ ...item, count: totals.get(item.id) ?? 0 }))];
  const labels = new Map(categories.map(item => [item.id, item.label]));
  const featured = shortcuts.flatMap(id => entries.filter(entry => entry.id === id));

  function chooseCategory(id: string) {
    updateFilters(query, id);
    if ((resultsTitle.current?.getBoundingClientRect().top ?? 0) < 0) resultsTitle.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className="site-container kb-catalog">
      <aside className="kb-facets" aria-label="按类别查阅">
        <h2>条目分类</h2>
        <ul>{facets.map(item => (
          <li key={item.id}><button type="button" aria-pressed={item.id === categoryId} onClick={() => chooseCategory(item.id)}>
            <span>{item.label}</span><span className="kb-facet-number">{item.count}</span>
          </button></li>
        ))}</ul>
      </aside>
      <section className="kb-results" aria-labelledby="kb-results-title">
        <div role="search" className="kb-search">
          <Search size={21} aria-hidden="true" />
          <input ref={searchInput} type="search" aria-label="搜索条目" placeholder="查人物、别名、物件或剧情，如「均 书刀」" value={query} onChange={event => updateFilters(event.target.value, categoryId)} />
          {query && <button type="button" onClick={() => { updateFilters("", categoryId); searchInput.current?.focus(); }} aria-label="清空搜索" title="清空搜索"><X size={20} aria-hidden="true" /></button>}
        </div>
        {!query && !category && featured.length > 0 && <nav className="kb-quick" aria-label="快捷查阅">
          <span>快捷查阅</span>
          {featured.map(entry => <Link key={entry.id} href={`/ontology/${entry.id}`}>{entry.label}<ArrowRight size={13} aria-hidden="true" /></Link>)}
        </nav>}
        <div className="kb-results-bar">
          <div>
            <h2 id="kb-results-title" ref={resultsTitle}>{category?.label ?? (query.trim() ? "搜索结果" : "全部条目")}</h2>
            <p role="status">{hits.length} 条结果</p>
          </div>
          <label className="kb-mobile-facet">
            <span className="sr-only">条目分类</span>
            <select value={categoryId} onChange={event => chooseCategory(event.target.value)}>
              {facets.map(item => <option key={item.id} value={item.id}>{item.label} · {item.count}</option>)}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </label>
        </div>
        {hits.length ? <ul className="kb-result-list">
          {hits.slice(0, visible).map(({ entry, alias, context }) => (
            <li key={entry.id}><Link className="kb-result" href={`/ontology/${entry.id}`} prefetch={false} aria-labelledby={`kb-result-${entry.id}`}>
              <div>
                <p className="kb-result-type">{labels.get(entry.type)}{entry.claimCount > 0 && <span>{entry.claimCount} 条有据关系</span>}</p>
                <h3 id={`kb-result-${entry.id}`}>{entry.label}</h3>
                {entry.description && <p className="kb-result-summary">{entry.description}</p>}
                {(alias || entry.aliases?.length || context || (!entry.description && entry.context.length)) ? <p className="kb-result-note">
                  {alias ? `匹配别名：${alias}` : entry.aliases?.length ? `别名：${entry.aliases.slice(0, 3).join("、")}` : `关联：${context ?? entry.context.slice(0, 3).join("、")}`}
                </p> : null}
              </div>
              <ArrowRight size={19} aria-hidden="true" />
            </Link></li>
          ))}
        </ul> : <div className="kb-empty">
          <Search size={24} aria-hidden="true" />
          <p>没有找到符合条件的条目。</p>
          <button type="button" className="kb-button" onClick={() => updateFilters("", "")}>重置筛选</button>
        </div>}
        {hits.length > visible && <button type="button" className="kb-button kb-more" onClick={() => updateFilters(query, categoryId, visible + pageSize)}>显示更多 <ChevronDown size={16} aria-hidden="true" /></button>}
      </section>
    </div>
  );
}