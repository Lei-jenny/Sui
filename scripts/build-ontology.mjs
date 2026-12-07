import { readFile, writeFile } from "node:fs/promises";
import { buildOntology, toJsonLd } from "./ontology.mjs";
import { indexArchive } from "./archive-search.mjs";

const file = path => new URL(path, import.meta.url);
const read = async path => JSON.parse(await readFile(file(path), "utf8"));
const write = (path, value) => writeFile(file(path), `${JSON.stringify(value, null, 2)}\n`, "utf8");

const data = await read("../content/site-data.json");
const graph = buildOntology(data, await read("../ontology/knowledge.json"));
const routes = await read("../src/lib/archive-routes.json");
const archive = (await Promise.all(data.documents.map(async ({ id, title, path }) => {
  const href = routes[path];
  if (!href) throw new Error(`Missing archive route: ${path}`);
  const markdown = await readFile(file(`../content/${path}`), "utf8");
  return indexArchive({ id, title, href, markdown });
}))).flat();
await Promise.all([
  write("../content/ontology.generated.json", graph),
  write("../content/archive-search.generated.json", archive),
  write("../public/ontology.jsonld", toJsonLd(graph)),
]);
console.log(`Ontology: ${graph.entities.length} entities, ${graph.links.length} index links, ${graph.claims.length} sourced claims`);
console.log(`Archive search: ${archive.length} sections across ${data.documents.length} documents`);