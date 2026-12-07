import assert from "node:assert/strict";
import test from "node:test";
import { createDirectoryIndex, searchArchive, searchDirectory } from "../src/lib/ontology-search.ts";

const index = createDirectoryIndex([
  { id: "jun", label: "均", type: "person", context: ["书刀"], claimCount: 1 },
  { id: "knife", label: "书刀", type: "artifact", description: "颉交给均的物件", context: [], claimCount: 1 },
  { id: "spring", label: "春分", type: "work", context: ["仇白"], claimCount: 0 },
  { id: "chongyue", label: "重岳", type: "person", aliases: ["朔"], context: ["春分"], claimCount: 0 },
  { id: "dc-st5", label: "无名之辈", type: "scene", context: ["春分"], claimCount: 3 },
]);

test("exact titles, aliases and IDs outrank neighboring references", () => {
  assert.equal(searchDirectory(index, " 《春分》 ")[0].entry.id, "spring");
  assert.equal(searchDirectory(index, "朔")[0].alias, "朔");
  assert.equal(searchDirectory(index, "ＤＣ－ＳＴ５")[0].entry.id, "dc-st5");
});

test("all terms must match even when they come from different fields", () => {
  const results = searchDirectory(index, "均 书刀");
  assert.deepEqual(results.map(row => row.entry.id), ["knife", "jun"]);
  assert.equal(results[1].context, "书刀");
  assert.equal(searchDirectory(index, "朔 不存在").length, 0);
});

test("archive results keep the exact section route and use the strongest paragraph", () => {
  const sections = [{ id: "guide:spring", title: "逐篇指南", heading: "春分", href: "/guide#spring", blocks: [
    { text: "本篇为专题档案。" },
    { text: "嵯峨在谋善村回想夕的画卷。", subheading: "无名之辈" },
  ] }];
  const [hit] = searchArchive(sections, "春分 画卷");
  assert.equal(hit.section.href, "/guide#spring");
  assert.match(hit.excerpt, /嵯峨在谋善村/);
  assert.equal(searchArchive(sections, "专题 画卷").length, 0);
});