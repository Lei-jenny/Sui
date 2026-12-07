import assert from "node:assert/strict";
import test from "node:test";
import { indexArchive } from "./archive-search.mjs";

test("preserves anchored passages, unanchored subheadings, and table rows without raw syntax", () => {
  const markdown = `# 活动档案

## 补充阅读 {#reading}

### 归还书刀

她在**雨夜**带来了[书刀][source]。

| 章节 | 地点 |
| --- | --- |
| DC-ST5 | 谋善村 |

### 另一个节点 {#another}

新的正文。

[source]: https://example.com/story
`;
  const result = indexArchive({ id: "guide", title: "活动档案", href: "/guide", markdown });
  assert.equal(result.length, 2);
  assert.equal(result[0].href, "/guide#reading");
  assert.deepEqual(result[0].blocks, [
    { text: "她在雨夜带来了书刀。", subheading: "归还书刀" },
    { text: "DC-ST5 | 谋善村", subheading: "归还书刀" },
  ]);
  assert.equal(result[1].href, "/guide#another");
  assert.deepEqual(result[1].blocks, [{ text: "新的正文。" }]);
});