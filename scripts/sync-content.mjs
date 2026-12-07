import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const files = {
  "arknights_sui_story.md": "01-story-overview.md",
  "arknights_sui_prequel_chapter_guide.md": "02-chapter-guide.md",
  "arknights_zuo_le_story_bible.md": "03-zuo-le-story-bible.md",
  "arknights_sui_character_dossiers.md": "04-character-dossiers.md",
};

const root = process.argv[2];
if (!root) throw new Error("Usage: node scripts/sync-content.mjs <source-directory>");

const output = new URL("../content/", import.meta.url);
const readSource = async (name) => (await readFile(resolve(root, name), "utf8"))
  .replace(/^\uFEFF/, "")
  .replace(/\r\n/g, "\n");
const data = JSON.parse(await readSource("arknights_sui_story_data.json"));
const contents = await Promise.all(Object.entries(files).map(async ([source, target]) => {
  const markdown = await readSource(source);
  const linked = markdown.replace(/\]\((arknights_[\w-]+\.md)(?=[)#])/g, (match, name) =>
    files[name] ? `](${files[name]}` : match,
  );
  return [target, linked.replace(/^<a id="([\w-]+)"><\/a>\r?\n(## [^\r\n]+)$/gm, "$2 {#$1}")];
}));

for (const document of data.documents) {
  if (!Object.hasOwn(files, document.path)) throw new Error(`Unknown source document: ${document.path}`);
  document.path = files[document.path];
}
data.canonicalDocument = files[data.canonicalDocument];

await Promise.all([...contents, ["site-data.json", JSON.stringify(data, null, 2) + "\n"]]
  .map(([name, content]) => writeFile(new URL(name, output), content, "utf8")));