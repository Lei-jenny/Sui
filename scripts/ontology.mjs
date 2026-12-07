const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function check(condition, message) {
  if (!condition) throw new Error(`Ontology: ${message}`);
}

function index(rows, kind, pattern = slug) {
  check(Array.isArray(rows), `expected an array of ${kind} records`);
  const entries = new Map();
  for (const row of rows) {
    check(typeof row?.id === "string" && pattern.test(row.id), `invalid ${kind} id: ${row?.id}`);
    check(!entries.has(row.id), `duplicate ${kind} id: ${row.id}`);
    entries.set(row.id, row);
  }
  return entries;
}

export function buildOntology(data, model) {
  check(model.version === 1, `unsupported model version: ${model.version}`);
  const classes = index(model.classes, "class");
  const predicates = index(model.predicates, "predicate");
  const layers = index(model.layers, "narrative layer");
  const branches = index(model.branches, "branch");
  const evidenceLevels = index(data.evidenceLevels, "evidence level");
  for (const terms of [classes, predicates, layers, branches, evidenceLevels]) {
    for (const term of terms.values()) {
      check(typeof term.label === "string" && term.label.trim(), `${term.id}: missing label`);
    }
  }
  const entities = index([
    ...data.characters.map(row => ({ id: row.id, type: "person", label: row.name, aliases: row.aliases, href: `/characters/${row.id}` })),
    ...data.supportingCharacters.map(row => ({ id: row.id, type: "person", label: row.name, description: row.arcSummary, href: `/characters/${row.id}` })),
    ...data.works.map(row => ({ id: row.id, type: "work", label: row.title, description: row.summary, href: `/stories/${row.id}` })),
    ...data.timeline.map(row => ({ id: row.id, type: "event", label: row.title, description: row.summary, href: "/timeline" })),
    ...data.sources.map(row => ({ id: row.id, type: "source", label: row.title, href: row.url })),
    ...(data.documents ?? []).map(row => ({ id: row.id, type: "document", label: row.title, href: ({ "canonical-overview": "/archive", "chapter-guide": "/guide", "character-and-writing-bible": "/writing/zuo-le", "character-dossiers": "/archive/characters" })[row.role] })),
    ...(data.openQuestions ?? []).map(row => ({ id: row.id, type: "question", label: row.question, href: "/questions" })),
    ...(data.writingHooks ?? []).map(row => ({ id: row.id, type: "writing-hook", label: row.title, description: row.premise, href: "/writing/zuo-le" })),
    ...model.entities,
  ], "entity");

  for (const entity of entities.values()) {
    check(classes.has(entity.type), `${entity.id}: unknown class ${entity.type}`);
    check(typeof entity.label === "string" && entity.label.trim(), `${entity.id}: missing label`);
    if (entity.href !== undefined) {
      check(typeof entity.href === "string" && /^(?:\/(?![/\\])[^\\\s]*|https:\/\/[^/\s\\]+[^\s\\]*)$/.test(entity.href), `${entity.id}: invalid link`);
    }
    if (entity.type === "source") check(entity.href?.startsWith("https://"), `${entity.id}: source needs an HTTPS URL`);
    if (entity.aliases !== undefined) check(Array.isArray(entity.aliases) && entity.aliases.every(alias => typeof alias === "string" && alias.trim()), `${entity.id}: invalid aliases`);
  }
  for (const predicate of predicates.values()) {
    check(["index", "claim"].includes(predicate.kind), `${predicate.id}: invalid predicate kind`);
    check(predicate.label?.trim() && predicate.inverseLabel?.trim(), `${predicate.id}: needs forward and inverse labels`);
    for (const side of [predicate.domain, predicate.range]) {
      check(Array.isArray(side) && side.length > 0, `${predicate.id}: empty domain or range`);
      for (const type of side) check(classes.has(type), `${predicate.id}: unknown class ${type}`);
    }
  }
  for (const branch of branches.values()) {
    check(entities.get(branch.work)?.type === "work", `${branch.id}: branch needs a valid work`);
  }

  const link = (subject, predicate, object, note) => ({ id: `${predicate}:${subject}:${object}`, subject, predicate, object, ...(note && { note }) });
  const links = index([
    ...data.works.flatMap(work => [
      ...work.characters.map(person => link(person, "related-to-work", work.id)),
      ...work.sourceIds.map(source => link(work.id, "has-reference", source)),
    ]),
    ...data.timeline.flatMap(event => [
      ...(event.workId ? [link(event.id, "covered-in", event.workId)] : []),
      ...event.characters.map(person => link(event.id, "lists-person", person)),
      ...(event.sourceIds ?? []).map(source => link(event.id, "has-reference", source)),
    ]),
    ...data.characters.flatMap(person => [
      ...(person.profile?.documentId ? [link(person.id, "has-profile", person.profile.documentId)] : []),
      ...(person.profile?.sourceIds ?? []).map(source => link(person.id, "has-reference", source)),
    ]),
    ...data.supportingCharacters.flatMap(person => [
      ...(person.documentId ? [link(person.id, "has-profile", person.documentId)] : []),
      ...(person.arcStages ?? []).map(stage => link(person.id, "related-to-work", stage.workId, stage.label)),
    ]),
    ...(data.documents ?? []).flatMap(document => (document.coversWorkIds ?? []).map(work => link(document.id, "indexes-work", work))),
    ...data.relationships.map(row => link(row.source, "profile-connection", row.target, row.label)),
    ...(model.links ?? []).map(row => link(row.subject, row.predicate, row.object, row.note)),
  ], "index link", /^[a-z0-9-]+:[a-z0-9-]+:[a-z0-9-]+$/);
  const claims = index(model.claims, "claim");

  for (const [kind, rows] of [["index", links], ["claim", claims]]) {
    for (const row of rows.values()) {
      const subject = entities.get(row.subject);
      const object = entities.get(row.object);
      const predicate = predicates.get(row.predicate);
      check(predicate?.kind === kind, `${row.id}: unknown ${kind} predicate ${row.predicate}`);
      check(subject && predicate.domain.includes(subject.type), `${row.id}: invalid subject ${row.subject} for ${row.predicate}`);
      check(object && predicate.range.includes(object.type), `${row.id}: invalid object ${row.object} for ${row.predicate}`);
      if (kind === "index") continue;

      const layer = layers.get(row.layer);
      check(layer, `${row.id}: unknown narrative layer ${row.layer}`);
      check(evidenceLevels.has(row.evidence), `${row.id}: unknown evidence level ${row.evidence}`);
      check(typeof row.note === "string" && row.note.trim(), `${row.id}: missing claim note`);
      check(Array.isArray(row.citations) && row.citations.length > 0, `${row.id}: needs a citation`);
      for (const citation of row.citations) {
        check(entities.get(citation.source)?.type === "source", `${row.id}: invalid citation ${citation.source}`);
        check(typeof citation.locator === "string" && citation.locator.trim(), `${row.id}: missing citation locator`);
      }
      if (layer.requiresBranch) check(branches.has(row.branch), `${row.id}: needs a named branch`);
      else check(row.branch === undefined, `${row.id}: branch not allowed on ${row.layer}`);
    }
  }

  return {
    version: model.version,
    classes: [...classes.values()], predicates: [...predicates.values()],
    layers: [...layers.values()], branches: [...branches.values()], evidenceLevels: [...evidenceLevels.values()],
    entities: [...entities.values()], links: [...links.values()], claims: [...claims.values()],
  };
}

const site = "https://lei-jenny.github.io/Sui";
const vocabulary = `${site}/ontology.jsonld#`;
const iri = (kind, id) => `kb:${kind}-${id}`;

export function toJsonLd(graph) {
  const ref = (kind, id) => ({ "@id": iri(kind, id) });
  const term = (kind, row, type) => ({ "@id": iri(kind, row.id), "@type": type, label: row.label });
  const relationship = row => ({
    subject: ref("entity", row.subject), predicate: ref("predicate", row.predicate), object: ref("entity", row.object),
    ...(row.note && { description: row.note }),
  });

  return {
    "@context": {
      "@vocab": vocabulary, kb: vocabulary,
      rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
      rdfs: "http://www.w3.org/2000/01/rdf-schema#",
      schema: "https://schema.org/",
      label: "rdfs:label", description: "schema:description", aliases: "schema:alternateName",
      url: { "@id": "schema:url", "@type": "@id" },
      subject: "rdf:subject", predicate: "rdf:predicate", object: "rdf:object",
    },
    "@graph": [
      ...["StoryClaim", "IndexLink", "NarrativeLayer", "StoryBranch", "EvidenceLevel"].map(id => ({ "@id": `kb:${id}`, "@type": "rdfs:Class" })),
      ...graph.classes.map(row => term("type", row, "rdfs:Class")),
      ...graph.predicates.map(row => ({
        ...term("predicate", row, "rdf:Property"), relationKind: row.kind, inverseLabel: row.inverseLabel,
        subjectTypes: row.domain.map(id => ref("type", id)), objectTypes: row.range.map(id => ref("type", id)),
      })),
      ...graph.layers.map(row => ({ ...term("layer", row, "kb:NarrativeLayer"), requiresBranch: Boolean(row.requiresBranch) })),
      ...graph.branches.map(row => ({ ...term("branch", row, "kb:StoryBranch"), work: ref("entity", row.work) })),
      ...graph.evidenceLevels.map(row => ({ ...term("evidence", row, "kb:EvidenceLevel"), description: row.description })),
      ...graph.entities.map(row => ({
        ...term("entity", row, iri("type", row.type)), description: row.description, aliases: row.aliases,
        url: row.href?.startsWith("/") ? `${site}${row.href}` : row.href,
      })),
      ...graph.links.map(row => ({ "@id": iri("link", row.id), "@type": "kb:IndexLink", ...relationship(row) })),
      ...graph.claims.map(row => ({
        "@id": iri("claim", row.id), "@type": ["rdf:Statement", "kb:StoryClaim"], ...relationship(row),
        narrativeLayer: ref("layer", row.layer), evidenceLevel: ref("evidence", row.evidence),
        ...(row.branch && { branch: ref("branch", row.branch) }),
        citations: row.citations.map(citation => ({ source: ref("entity", citation.source), locator: citation.locator })),
      })),
    ],
  };
}