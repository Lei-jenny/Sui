import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, FileText } from "lucide-react";
import { entities, entityConnections, entityType, findEntity, ontologyHref } from "@/lib/ontology";

type Props = { params: Promise<{ id: string }> };
type IndexLink = ReturnType<typeof entityConnections>["links"][number];

export const dynamicParams = false;

export function generateStaticParams() {
  return entities.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = findEntity((await params).id);
  if (!entry) notFound();
  return { title: `${entry.label} · 知识索引` };
}

function GroupedLinks({ links }: { links: IndexLink[] }) {
  const groups = new Map<string, IndexLink[]>();
  for (const item of links) {
    const group = groups.get(item.label) ?? [];
    group.push(item);
    groups.set(item.label, group);
  }
  return <div className="kb-link-groups">{[...groups].map(([label, items]) => (
    <details key={label} open={items.length <= 6 || items[0].predicate === "scene-of"}>
      <summary><span>{label}</span><span>{items.length}</span><ChevronDown size={17} aria-hidden="true" /></summary>
      <ul>{items.map(row => (
        <li key={row.id}>
          <Link href={ontologyHref(row.other.id)}><span>{row.other.label}</span><ArrowRight size={16} aria-hidden="true" /></Link>
          {row.note && <p>{row.note}</p>}
        </li>
      ))}</ul>
    </details>
  ))}</div>;
}

export default async function EntityPage({ params }: Props) {
  const entry = findEntity((await params).id);
  if (!entry) notFound();
  const { links, claims, citedBy } = entityConnections(entry.id);
  const references = links.filter(row => row.predicate === "has-reference" && row.other.type === "source");
  const related = links.filter(row => !references.includes(row));
  const sections = [
    { id: "claims", label: "有据关系", count: claims.length },
    { id: "citations", label: "原文支持的断言", count: citedBy.length },
    { id: "references", label: "参考出处", count: references.length },
    { id: "index-links", label: "档案关联", count: related.length },
  ].filter(section => section.count > 0);
  return (
    <div className="kb-page">
      <header className="kb-header">
        <div className="site-container kb-entry-head">
          <nav className="kb-breadcrumb" aria-label="当前位置">
            <Link href="/ontology"><ArrowLeft size={14} aria-hidden="true" />知识索引</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <Link href={`/ontology?type=${entry.type}`}>{entityType(entry.type)}</Link>
          </nav>
          <h1>{entry.label}</h1>
          {!!entry.aliases?.length && <p className="kb-aliases">别名：{entry.aliases.join("、")}</p>}
          {entry.description && <p className="kb-entry-summary">{entry.description}</p>}
          {entry.href && (entry.href.startsWith("/")
            ? <Link className="kb-button" href={entry.href}><FileText size={16} aria-hidden="true" />阅读档案</Link>
            : <a className="kb-button" href={entry.href} rel="noreferrer"><BookOpen size={16} aria-hidden="true" />{entry.type === "source" ? "查看原文" : "查看原始资料"}<ArrowUpRight size={15} aria-hidden="true" /></a>)}
        </div>
      </header>
      <div className="site-container kb-reading">
        {sections.length > 0 && <nav className="kb-outline" aria-label="本页目录">
          <h2>本页目录</h2>
          <ul>{sections.map(section => (
            <li key={section.id}><a href={`#${section.id}`}><span>{section.label}</span><span>{section.count}</span></a></li>
          ))}</ul>
        </nav>}
        <div className="kb-reading-main">
          {claims.length > 0 && <section className="kb-detail-section" id="claims" aria-labelledby="claim-title">
            <h2 id="claim-title">有据关系</h2>
            <div>{claims.map(row => (
              <article className="kb-claim" key={row.id} id={row.id}>
                <div className="kb-claim-heading">
                  <h3><span>{row.label}</span><Link href={ontologyHref(row.other.id)}>{row.other.label}<ArrowRight size={17} aria-hidden="true" /></Link></h3>
                  <p className="kb-claim-tags"><strong data-evidence={row.evidence.id}>{row.evidence.label}</strong><span>{row.layer.label}</span>{row.branch && <span>{row.branch.label}</span>}</p>
                </div>
                <p className="kb-claim-note">{row.note}</p>
                <ul className="kb-citations">{row.citations.map(({ source, locator }) => (
                  <li key={JSON.stringify([source.id, locator])}>
                    <BookOpen size={17} aria-hidden="true" />
                    <div><a href={source.href} rel="noreferrer">{source.label}<ArrowUpRight size={14} aria-hidden="true" /></a><p>{locator}</p></div>
                    <Link className="kb-citation-index" href={ontologyHref(source.id)} aria-label={`查看来源条目：${source.label}`}>来源索引</Link>
                  </li>
                ))}</ul>
              </article>
            ))}</div>
          </section>}
          {citedBy.length > 0 && <section className="kb-detail-section" id="citations" aria-labelledby="citation-title">
            <h2 id="citation-title">原文支持的断言</h2>
            <ul className="kb-reference-list">{citedBy.map(row => (
              <li key={JSON.stringify([row.id, row.locator])}>
                <Link href={`${ontologyHref(row.subject.id)}#${row.id}`}><span>{row.subject.label} · {row.label} · {row.object.label}</span><ArrowRight size={16} aria-hidden="true" /></Link>
                <p>{row.locator}</p>
              </li>
            ))}</ul>
          </section>}
          {references.length > 0 && <section className="kb-detail-section" id="references" aria-labelledby="references-title">
            <h2 id="references-title">参考出处</h2>
            <ul className="kb-reference-list">{references.map(row => (
              <li className="kb-reference-row" key={row.id}>
                <a href={row.other.href} rel="noreferrer"><BookOpen size={17} aria-hidden="true" /><span>{row.other.label}</span><ArrowUpRight size={14} aria-hidden="true" /></a>
                <Link className="kb-citation-index" href={ontologyHref(row.other.id)} aria-label={`查看来源条目：${row.other.label}`}>来源索引</Link>
              </li>
            ))}</ul>
          </section>}
          {related.length > 0 && <section className="kb-detail-section" id="index-links" aria-labelledby="links-title">
            <h2 id="links-title">档案关联</h2>
            <GroupedLinks links={related} />
          </section>}
          {!sections.length && <p className="kb-entry-summary">暂无关联条目。</p>}
        </div>
      </div>
    </div>
  );
}