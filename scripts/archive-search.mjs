import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const parser = unified().use(remarkParse).use(remarkGfm);
const anchorSuffix = /^(.*?)\s+\{#([\w-]+)\}$/;
const blockTypes = new Set(["paragraph", "blockquote", "list", "table"]);

function plainText(node, separator = "") {
  if (node.type === "html" || node.type === "definition") return "";
  if (node.type === "image" || node.type === "imageReference") return node.alt ?? "";
  if (node.type === "break") return " ";
  if (node.value) return node.value;
  return (node.children ?? []).map(child => plainText(child, separator)).join(separator);
}

export function indexArchive({ id, title, href, markdown }) {
  const sections = [];
  const createSection = (heading, anchor) => {
    const section = { id: `${id}:${anchor ?? "intro"}`, title, heading, href: anchor ? `${href}#${anchor}` : href, blocks: [] };
    sections.push(section);
    return section;
  };
  let current = createSection(title);
  let subheading;
  for (const node of parser.parse(markdown).children) {
    if (node.type === "heading") {
      const heading = plainText(node);
      const anchor = heading.match(anchorSuffix);
      if (anchor && node.depth >= 2 && node.depth <= 4) {
        current = createSection(anchor[1], anchor[2]);
        subheading = undefined;
      } else if (node.depth > 1) {
        subheading = heading;
      }
    } else if (blockTypes.has(node.type)) {
      const blocks = node.type === "table" ? node.children.slice(1) : node.type === "list" ? node.children : [node];
      for (const block of blocks) {
        const separator = node.type === "table" ? " | " : " ";
        const text = (block.children ?? []).map(child => plainText(child)).join(node.type === "paragraph" ? "" : separator).replace(/\s+/g, " ").trim();
        if (text) current.blocks.push({ text, ...(subheading && { subheading }) });
      }
    }
  }
  return sections.filter(section => section.blocks.length > 0);
}