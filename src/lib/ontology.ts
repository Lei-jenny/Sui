import data from "../../content/ontology.generated.json";

type Term = { id: string; label: string };
type Entity = Term & { type: string; aliases?: string[]; description?: string; href?: string };
type Connection = { id: string; subject: string; predicate: string; object: string; note?: string };
type Claim = Connection & {
  evidence: string; layer: string; branch?: string;
  citations: { source: string; locator: string }[];
};
const graph: {
  classes: Term[]; entities: Entity[]; predicates: (Term & { inverseLabel: string })[];
  layers: Term[]; branches: Term[]; evidenceLevels: Term[]; links: Connection[]; claims: Claim[];
} = data;

export const { classes, entities } = graph;

const byId = <RecordType extends { id: string }>(rows: RecordType[]) => new Map(rows.map(row => [row.id, row]));
const entityIndex = byId(entities);
const classIndex = byId(classes);
const predicateIndex = byId(graph.predicates);
const layerIndex = byId(graph.layers);
const branchIndex = byId(graph.branches);
const evidenceIndex = byId(graph.evidenceLevels);

export const ontologyHref = (id: string) => `/ontology/${id}`;
export const findEntity = (id: string) => entityIndex.get(id);
export const entityType = (id: string) => classIndex.get(id)!.label;

function connection(entity: string, row: Connection) {
  const outgoing = row.subject === entity;
  const predicate = predicateIndex.get(row.predicate)!;
  return {
    id: row.id,
    predicate: row.predicate,
    note: row.note,
    label: outgoing ? predicate.label : predicate.inverseLabel,
    other: entityIndex.get(outgoing ? row.object : row.subject)!,
  };
}

export function entityConnections(id: string) {
  const touches = (row: { subject: string; object: string }) => row.subject === id || row.object === id;
  return {
    links: graph.links.filter(touches).map(row => connection(id, row)),
    claims: graph.claims.filter(touches).map(row => ({
      ...connection(id, row),
      evidence: evidenceIndex.get(row.evidence)!,
      layer: layerIndex.get(row.layer)!,
      branch: row.branch ? branchIndex.get(row.branch) : undefined,
      citations: row.citations.map(citation => ({ source: entityIndex.get(citation.source)!, locator: citation.locator })),
    })),
    citedBy: graph.claims.flatMap(row => row.citations.filter(citation => citation.source === id).map(citation => ({
      id: row.id, subject: entityIndex.get(row.subject)!, object: entityIndex.get(row.object)!,
      label: predicateIndex.get(row.predicate)!.label, locator: citation.locator,
    }))),
  };
}