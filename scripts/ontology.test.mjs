import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildOntology, toJsonLd } from "./ontology.mjs";

const fixture = () => ({
  data: {
    characters: [], supportingCharacters: [], works: [], timeline: [], sources: [], relationships: [],
    evidenceLevels: [{ id: "text", label: "Text" }, { id: "inference", label: "Inference" }],
  },
  model: {
    version: 1,
    classes: ["person", "place", "source"].map(id => ({ id, label: id })),
    predicates: [{ id: "visits", label: "Visits", inverseLabel: "Visited by", kind: "claim", domain: ["person"], range: ["place"] }],
    layers: [{ id: "present", label: "Present" }, { id: "alternate", label: "Alternate", requiresBranch: true }],
    branches: [],
    entities: [
      { id: "person-a", type: "person", label: "Person" },
      { id: "place-a", type: "place", label: "Place" },
      { id: "source-a", type: "source", label: "Source", href: "https://example.com/story" },
    ],
    claims: [{ id: "visit", subject: "person-a", predicate: "visits", object: "place-a", evidence: "text", layer: "present", citations: [{ source: "source-a", locator: "Opening scene" }], note: "Visit" }],
  },
});

test("a new entity and a typed, sourced claim need no UI or compiler change", () => {
  const { data, model } = fixture();
  model.classes.push({ id: "faction", label: "Faction" });
  model.predicates.push({ id: "belongs-to", label: "Belongs to", inverseLabel: "Member", kind: "claim", domain: ["person"], range: ["faction"] });
  model.entities.push({ id: "faction-a", type: "faction", label: "Faction A" });
  model.claims.push({ ...model.claims[0], id: "join-faction", predicate: "belongs-to", object: "faction-a" });
  const graph = buildOntology(data, model);
  assert.equal(graph.entities.length, 4);
  assert.deepEqual(graph.claims, model.claims);
  assert.equal(graph.links.length, 0);
});

test("duplicate IDs and malformed facts fail with the offending ID", () => {
  const cases = [
    [model => model.entities.push(model.entities[0]), /duplicate entity id: person-a/],
    [model => { model.claims[0].object = "person-a"; }, /visit: invalid object person-a/],
    [model => { model.claims[0].citations = []; }, /visit: needs a citation/],
    [model => { model.claims[0].citations[0].source = "missing"; }, /visit: invalid citation missing/],
    [model => { delete model.entities[2].href; }, /source-a: source needs an HTTPS URL/],
    [model => { model.claims[0].layer = "alternate"; }, /visit: needs a named branch/],
    [model => { model.claims[0].branch = "ending-a"; }, /visit: branch not allowed/],
  ];
  for (const [mutate, expected] of cases) {
    const { data, model } = fixture();
    mutate(model);
    assert.throws(() => buildOntology(data, model), expected);
  }
});

test("the real Chunfen records distinguish mentions, appearances, and archive links", () => {
  const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  const graph = buildOntology(read("../content/site-data.json"), read("../ontology/knowledge.json"));
  assert.equal(graph.links.filter(row => row.predicate === "scene-of" && row.object === "a-death-in-chunfen").length, 6);
  assert.ok(graph.links.some(row => row.subject === "dusk" && row.predicate === "related-to-work" && row.object === "a-death-in-chunfen"));
  assert.ok(graph.claims.some(row => row.subject === "dusk" && row.predicate === "mentioned-in" && row.object === "dc-st5" && row.layer === "testimony"));
  assert.ok(graph.claims.some(row => row.subject === "qiubai" && row.predicate === "appears-in" && row.object === "dc-st4"));
  assert.ok(!graph.claims.some(row => row.subject === "dusk" && row.predicate === "appears-in" && row.object.startsWith("dc-")));
  assert.equal(graph.branches.length, 5);
  assert.ok(graph.links.some(row => row.subject === "chongyue" && row.predicate === "has-profile" && row.object === "sui-dossier"));
});

test("JSON-LD exports qualified claims without silently asserting their triples", () => {
  const { data, model } = fixture();
  data.works.push({ id: "fictional-work", title: "Work", characters: [], sourceIds: [] });
  model.classes.push({ id: "work", label: "Work" });
  model.branches.push({ id: "ending-a", work: "fictional-work", label: "Ending A" });
  Object.assign(model.claims[0], { layer: "alternate", branch: "ending-a", evidence: "inference" });
  const jsonLd = toJsonLd(buildOntology(data, model));
  const claim = jsonLd["@graph"].find(row => row["@id"] === "kb:claim-visit");
  const person = jsonLd["@graph"].find(row => row["@id"] === "kb:entity-person-a");
  assert.deepEqual(claim.branch, { "@id": "kb:branch-ending-a" });
  assert.deepEqual(claim.evidenceLevel, { "@id": "kb:evidence-inference" });
  assert.equal(claim.citations[0].locator, "Opening scene");
  assert.equal(person["kb:predicate-visits"], undefined);
});