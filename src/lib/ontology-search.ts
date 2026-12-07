export type DirectoryEntry = {
  id: string;
  label: string;
  type: string;
  description?: string;
  aliases?: string[];
  context: string[];
  claimCount: number;
};

export type ArchiveSection = {
  id: string;
  title: string;
  heading: string;
  href: string;
  blocks: { text: string; subheading?: string }[];
};

const normalize = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[《》「」『』“”]/g, "").trim();

export function createDirectoryIndex(entries: DirectoryEntry[]) {
  return entries.map(entry => ({
    entry,
    title: normalize(entry.label),
    id: normalize(entry.id),
    description: normalize(entry.description ?? ""),
    aliases: (entry.aliases ?? []).map(normalize),
    context: entry.context.map(normalize),
  }));
}

export function searchDirectory(index: ReturnType<typeof createDirectoryIndex>, query: string) {
  const phrase = normalize(query);
  if (!phrase) return index.map(({ entry }) => ({ entry, alias: undefined, context: undefined }));
  const words = [...new Set(phrase.split(/\s+/))];

  return index.flatMap(record => {
    const { entry, title, id, description, aliases, context } = record;
    const scores = words.map(word => {
      if (title.startsWith(word)) return 30;
      if (title.includes(word)) return 24;
      if (aliases.some(alias => alias.includes(word))) return 18;
      if (id.includes(word)) return 14;
      if (description.includes(word)) return 7;
      if (context.some(label => label.includes(word))) return 4;
      return 0;
    });
    if (scores.includes(0)) return [];
    const exact = title === phrase ? 1000 : aliases.includes(phrase) ? 800 : id === phrase ? 600 : 0;
    const aliasIndex = aliases.findIndex(alias => words.some(word => !title.includes(word) && alias.includes(word)));
    const contextIndex = context.findIndex(label => words.some(word => !title.includes(word) && label.includes(word)));
    return [{ entry, score: exact + scores.reduce<number>((sum, score) => sum + score, 0), alias: entry.aliases?.[aliasIndex], context: entry.context[contextIndex] }];
  }).sort((left, right) => right.score - left.score);
}

export function searchArchive(sections: ArchiveSection[], query: string) {
  const phrase = normalize(query);
  if (!phrase) return [];
  const words = [...new Set(phrase.split(/\s+/))];
  return sections.flatMap(section => {
    const heading = normalize(section.heading);
    const title = normalize(section.title);
    const best = section.blocks.reduce<{ text: string; subheading?: string; score: number } | undefined>((top, block) => {
      const text = normalize(block.text);
      const subheading = normalize(block.subheading ?? "");
      const scores = words.map(word => (heading.includes(word) ? 12 : 0) + (subheading.includes(word) ? 8 : 0)
        + (text.includes(word) ? 5 : 0) + (title.includes(word) ? 2 : 0));
      if (scores.includes(0)) return top;
      const score = scores.reduce((sum, value) => sum + value, 0) + (heading === phrase ? 20 : 0) + (text.includes(phrase) ? 4 : 0);
      return !top || score > top.score ? { ...block, score } : top;
    }, undefined);
    if (!best) return [];
    const position = Math.min(...words.map(word => best.text.toLowerCase().indexOf(word)).filter(index => index >= 0));
    const start = Number.isFinite(position) ? Math.max(0, position - 30) : 0;
    const end = start + 145;
    const excerpt = `${start > 0 ? "…" : ""}${best.text.slice(start, end)}${end < best.text.length ? "…" : ""}`;
    return [{ section, excerpt, subheading: best.subheading, score: best.score }];
  }).sort((left, right) => right.score - left.score);
}